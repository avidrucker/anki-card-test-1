// Checks the JavaScript a browser must load before the app can render: the
// files build/index.html loads directly (its module script and modulepreload
// links). Run after `pnpm build`. Fails when
//   - their total gzipped size is over LIMIT_GZIP_BYTES, or
//   - any of them contains CodeMirror's code. The editor is loaded on demand
//     (src/components/CodeEditor.jsx); one direct import of CodeMirror
//     anywhere in the app would put it back into the main file.
// Usage: node scripts/check-bundle-size.mjs [buildDir]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

// 58 KB at the time of writing (2026-12-25), so this leaves about 20% for growth.
const LIMIT_GZIP_BYTES = 70 * 1024;
// Class names that appear in CodeMirror's view code and nowhere in this app's own code.
const CODEMIRROR_MARKERS = ["cm-content", "cm-gutters"];

const buildDir = process.argv[2] ?? "build";
const indexHtml = readFileSync(join(buildDir, "index.html"), "utf8");
const urls = [
  ...indexHtml.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g),
  ...indexHtml.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g),
].map((m) => m[1]);
if (urls.length === 0) throw new Error(`No module scripts found in ${buildDir}/index.html`);

let total = 0;
const problems = [];
for (const url of urls) {
  const file = join(buildDir, url.replace(/^.*\/assets\//, "assets/"));
  const code = readFileSync(file);
  const gzip = gzipSync(code).length;
  total += gzip;
  console.log(`${(gzip / 1024).toFixed(1).padStart(7)} KB gzipped  ${file}`);
  const text = code.toString("utf8");
  const found = CODEMIRROR_MARKERS.filter((m) => text.includes(m));
  if (found.length) problems.push(`${file} contains CodeMirror (${found.join(", ")}): something imports it directly instead of through src/components/CodeEditor.jsx.`);
}
console.log(`${(total / 1024).toFixed(1).padStart(7)} KB gzipped in total (limit ${LIMIT_GZIP_BYTES / 1024} KB)`);
if (total > LIMIT_GZIP_BYTES) problems.push(`The JavaScript loaded at startup is ${(total / 1024).toFixed(1)} KB gzipped, over the ${LIMIT_GZIP_BYTES / 1024} KB limit.`);

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  process.exit(1);
}
console.log("✓ Startup JavaScript is within the limit and has no CodeMirror.");
