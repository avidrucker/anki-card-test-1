// Fetch the web fonts the built-in themes load from Google Fonts, so e2e tests
// and design goldens render with the real fonts and no network access.
//   npm run test:fonts
//
// Installs pinned @fontsource packages into a temporary folder and copies only
// the faces the themes request, and only the character subsets their text
// uses, into e2e/.fonts/ (git-ignored), with a manifest the tests read.
// Pinned versions make every machine get byte-identical font files.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCss2Url, fontsourceId } from "../e2e/support/googleFonts.js";

const PINNED = {
  "@fontsource/bangers": "5.3.1", "@fontsource/caveat": "5.3.1", "@fontsource/chilanka": "5.3.1",
  "@fontsource/cinzel": "5.3.1", "@fontsource/cinzel-decorative": "5.3.1", "@fontsource/comic-neue": "5.3.1",
  "@fontsource/courier-prime": "5.3.1", "@fontsource/dotgothic16": "5.3.2", "@fontsource/eb-garamond": "5.3.1",
  "@fontsource/exo-2": "5.3.1", "@fontsource/im-fell-english": "5.3.1", "@fontsource/klee-one": "5.3.2",
  "@fontsource/libre-baskerville": "5.3.1", "@fontsource/libre-franklin": "5.3.1", "@fontsource/m-plus-1-code": "5.3.2",
  "@fontsource/m-plus-1p": "5.3.1", "@fontsource/m-plus-rounded-1c": "5.3.1", "@fontsource/noto-sans-jp": "5.3.2",
  "@fontsource/noto-serif-jp": "5.3.2", "@fontsource/press-start-2p": "5.3.1", "@fontsource/roboto": "5.3.1",
  "@fontsource/roboto-mono": "5.3.1", "@fontsource/shippori-mincho-b1": "5.3.1", "@fontsource/source-code-pro": "5.3.2",
  "@fontsource/vt323": "5.3.1", "@fontsource/yomogi": "5.3.2", "@fontsource/yuji-syuku": "5.3.2",
  "@fontsource/zen-kurenaido": "5.3.2",
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "e2e/.fonts");

// Everything the themes and sample cards contain, plus printable ASCII/Latin-1
// so text typed in tests renders in the theme font too.
const sources = readdirSync(resolve(root, "public")).filter((f) => f.endsWith(".json"))
  .map((f) => readFileSync(resolve(root, "public", f), "utf8"));
const codepoints = new Set([...sources.join("")].map((c) => c.codePointAt(0)));
for (let c = 0x20; c <= 0xff; c++) codepoints.add(c);

function rangeUsed(range) {
  return range.split(",").some((part) => {
    const [a, b] = part.trim().replace(/^U\+/i, "").split("-");
    const lo = parseInt(a.replace(/\?/g, "0"), 16);
    const hi = b ? parseInt(b, 16) : parseInt(a.replace(/\?/g, "f"), 16);
    for (const c of codepoints) if (c >= lo && c <= hi) return true;
    return false;
  });
}

// Faces requested by the themes' Google Fonts URLs.
const faces = new Map();
for (const text of sources) {
  for (const m of text.matchAll(/https:\/\/fonts\.googleapis\.com\/css2\?[^"'\\)\s]+/g)) {
    for (const { family, faces: fs } of parseCss2Url(m[0].replace(/&amp;/g, "&"))) {
      for (const f of fs) faces.set(`${family}|${f.weight}|${f.style}`, { family, ...f });
    }
  }
}
const unknown = [...new Set([...faces.values()].map((f) => `@fontsource/${fontsourceId(f.family)}`))]
  .filter((pkg) => !PINNED[pkg]);
if (unknown.length) {
  console.error(`Not pinned: ${unknown.join(", ")}. Add them to PINNED in ${fileURLToPath(import.meta.url)}.`);
  process.exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), "test-fonts-"));
try {
  writeFileSync(join(tmp, "package.json"), "{}");
  console.log(`Installing ${Object.keys(PINNED).length} pinned @fontsource packages…`);
  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--no-save",
    ...Object.entries(PINNED).map(([p, v]) => `${p}@${v}`)], { cwd: tmp, stdio: "inherit", shell: process.platform === "win32" });

  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "files"), { recursive: true });
  const manifest = { generatedBy: "scripts/fetch-test-fonts.mjs", faces: {} };
  let fileCount = 0;
  for (const { family, weight, style } of faces.values()) {
    const pkgDir = join(tmp, "node_modules/@fontsource", fontsourceId(family));
    const cssFile = join(pkgDir, `${weight}${style === "italic" ? "-italic" : ""}.css`);
    if (!existsSync(cssFile)) throw new Error(`${family} ${weight} ${style}: no ${cssFile}`);
    const entries = [];
    for (const block of readFileSync(cssFile, "utf8").split("@font-face").slice(1)) {
      const file = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/)[1];
      const range = block.match(/unicode-range:\s*([^;]+);/)?.[1].trim();
      if (range && !rangeUsed(range)) continue;
      copyFileSync(join(pkgDir, "files", file), join(out, "files", file));
      entries.push({ file, unicodeRange: range ?? null });
      fileCount++;
    }
    manifest.faces[`${family}|${weight}|${style}`] = entries;
  }
  writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 1));
  console.log(`Wrote ${fileCount} font files for ${faces.size} faces to ${out}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
