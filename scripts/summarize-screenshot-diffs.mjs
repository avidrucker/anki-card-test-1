// After a failed screenshot comparison: print where each diff image differs,
// so the change can be located from the CI log without downloading artifacts.
//   node scripts/summarize-screenshot-diffs.mjs [test-results]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith("-diff.png") ? [p] : [];
});

let files = [];
try { files = walk(process.argv[2] || "test-results"); } catch { /* no results */ }
for (const file of files) {
  const { width, height, data } = PNG.sync.read(readFileSync(file));
  // Playwright marks differing pixels in red (255, 0, 0) on a faded copy.
  let n = 0, x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (data[i] > 200 && data[i + 1] < 60 && data[i + 2] < 60) {
      n++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  console.log(`${file}: ${n} px differ, in x ${x0}-${x1}, y ${y0}-${y1} (image ${width}x${height})`);
}
if (!files.length) console.log("No screenshot diffs found.");
