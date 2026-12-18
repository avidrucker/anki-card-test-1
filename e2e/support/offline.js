// Serve everything a design loads from local files, so rendering is the same on
// every machine and needs no network:
// - Google Fonts → fonts fetched by `npm run test:fonts` (e2e/.fonts)
// - jsDelivr copies of this repo's public/ files → public/
// - Tachyons from unpkg → node_modules/tachyons
// - other remote images → a fixed fixture picture
// - other remote pages (e.g. Code Rain's live <iframe>) → a blank placeholder
// Everything else non-local is blocked and recorded in `blocked`.
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCss2Url } from "./googleFonts.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FONT_DIR = resolve(root, "e2e/.fonts");
const FONT_HOST = "https://test-fonts.invalid/";
const REPO_CDN = "https://cdn.jsdelivr.net/gh/avidrucker/anki-card-test-1/public/";
const REMOTE_IMAGE = resolve(root, "e2e/fixtures/remote-image.png");
const PLACEHOLDER_PAGE = "<!doctype html><html><body style='margin:0;background:#808080'></body></html>";

const CONTENT_TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf", ".otf": "font/otf", ".css": "text/css" };
const contentType = (path) => CONTENT_TYPES[path.slice(path.lastIndexOf(".")).toLowerCase()] ?? "application/octet-stream";

let manifest;
function fontManifest() {
  if (!manifest) {
    const file = resolve(FONT_DIR, "manifest.json");
    if (!existsSync(file)) throw new Error("Test fonts are missing: run `npm run test:fonts` once.");
    manifest = JSON.parse(readFileSync(file, "utf8"));
  }
  return manifest;
}

/** CSS for a fonts.googleapis.com/css2 URL, pointing at the local font files. */
export function googleFontsCss(url, missing = []) {
  const { faces } = fontManifest();
  const blocks = [];
  for (const { family, faces: requested } of parseCss2Url(url)) {
    for (const { weight, style } of requested) {
      const entries = faces[`${family}|${weight}|${style}`];
      if (!entries) { missing.push(`${family} ${weight} ${style}`); continue; }
      for (const { file, unicodeRange } of entries) {
        blocks.push(`@font-face { font-family: '${family}'; font-style: ${style}; font-weight: ${weight}; ` +
          `font-display: block; src: url(${FONT_HOST}${file}) format('woff2');` +
          (unicodeRange ? ` unicode-range: ${unicodeRange};` : "") + " }");
      }
    }
  }
  return blocks.join("\n");
}

const isLocal = (url) => {
  const { hostname, protocol } = new URL(url);
  return protocol === "data:" || protocol === "blob:" || hostname === "localhost" || hostname === "127.0.0.1";
};

/** A file under `base`, or null if the path would escape it. */
function fileUnder(base, relative) {
  const path = normalize(resolve(base, decodeURIComponent(relative)));
  return path.startsWith(base + "/") && existsSync(path) ? path : null;
}

/**
 * Route a page's (or browser context's) requests to local files.
 * @returns {Promise<{ blocked: string[], missingFonts: string[], placeholders: string[] }>}
 *   requests that were blocked, Google Fonts faces with no local file, and
 *   remote pages replaced by a placeholder
 */
export async function serveOffline(target) {
  fontManifest(); // fail early with a clear message
  const report = { blocked: [], missingFonts: [], placeholders: [] };
  await target.route((url) => !isLocal(url.href), async (route) => {
    const request = route.request();
    const url = request.url();
    if (url.startsWith("https://fonts.googleapis.com/css2")) {
      return route.fulfill({ contentType: "text/css", body: googleFontsCss(url, report.missingFonts) });
    }
    if (url.startsWith(FONT_HOST)) {
      const file = fileUnder(resolve(FONT_DIR, "files"), url.slice(FONT_HOST.length));
      return file ? route.fulfill({ contentType: "font/woff2", body: readFileSync(file) }) : route.abort();
    }
    if (url.startsWith(REPO_CDN)) {
      const file = fileUnder(resolve(root, "public"), new URL(url).pathname.slice(new URL(REPO_CDN).pathname.length));
      if (file) return route.fulfill({ contentType: contentType(file), body: readFileSync(file) });
    }
    if (/^https:\/\/unpkg\.com\/tachyons@[^/]+\/css\/tachyons\.min\.css$/.test(url)) {
      return route.fulfill({ contentType: "text/css", body: readFileSync(resolve(root, "node_modules/tachyons/css/tachyons.min.css")) });
    }
    if (request.resourceType() === "image") {
      return route.fulfill({ contentType: "image/png", body: readFileSync(REMOTE_IMAGE) });
    }
    if (request.resourceType() === "document") {
      // Blocking would show the browser's error page, which differs between versions.
      report.placeholders.push(url);
      return route.fulfill({ contentType: "text/html", body: PLACEHOLDER_PAGE });
    }
    report.blocked.push(url);
    return route.abort();
  });
  return report;
}
