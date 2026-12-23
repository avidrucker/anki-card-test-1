// THROWAWAY (do not merge): writes one copy of Blackboard and Chalk per way of
// thickening Schoolbell, for public/scratch/schoolbell-thickness.html.
//   node public/scratch/make-variants.mjs
import { readFileSync, writeFileSync } from "node:fs";

const base = JSON.parse(readFileSync("public/Blackboard and Chalk.json", "utf8"));
const FACE = /@font-face\s*\{[^}]*Schoolbell Chalk[^}]*\}/;
const face = (file, extra = "") =>
  `@font-face { font-family: "Schoolbell Chalk"; src: url("scratch/${file}") format("woff2");${extra} }`;
// Chalkduster is first in the theme's font list; these pages are about the
// fallback, so it is dropped here (on a Mac it would otherwise win).
const noChalkduster = (css) => css.replace('font-family: Chalkduster, "Schoolbell Chalk", cursive', 'font-family: "Schoolbell Chalk", cursive');
const DILATE = (r) => `<svg width="0" height="0" style="position:absolute"><filter id="dilate"><feMorphology operator="dilate" radius="${r}"/></filter></svg>`;

export const VARIANTS = [
  ["plain", "Plain Schoolbell (no thickening)", face("schoolbell-regular.woff2"), ""],
  ["file-0.02", "Modified font file, +0.02 em", face("schoolbell-bold-0.02.woff2"), ""],
  ["file-0.035", "Modified font file, +0.035 em", face("schoolbell-bold-0.035.woff2"), ""],
  ["file-0.05", "Modified font file, +0.05 em (PR #11 now)", face("../SchoolbellChalk.woff2"), ""],
  ["file-0.07", "Modified font file, +0.07 em", face("schoolbell-bold-0.07.woff2"), ""],
  ["synth-bold", "Browser-synthesized bold (font-weight: 700)", face("schoolbell-regular.woff2", " font-weight: 400;"),
    "\n.chalkduster { font-weight: 700; font-synthesis-weight: auto; }"],
  ["stroke-0.4", "Outline: -webkit-text-stroke 0.4px", face("schoolbell-regular.woff2"),
    "\n.chalkduster { -webkit-text-stroke: 0.4px currentColor; }"],
  ["stroke-0.8", "Outline: -webkit-text-stroke 0.8px", face("schoolbell-regular.woff2"),
    "\n.chalkduster { -webkit-text-stroke: 0.8px currentColor; }"],
  ["stroke-1.2-outside", "Outline: text-stroke 1.2px, paint-order: stroke fill (outside only)", face("schoolbell-regular.woff2"),
    "\n.chalkduster { -webkit-text-stroke: 1.2px currentColor; paint-order: stroke fill; }"],
  ["shadow", "Text-shadow fake bold (4 × 0.5px)", face("schoolbell-regular.woff2"),
    "\n.chalkduster { text-shadow: 0.5px 0 currentColor, -0.5px 0 currentColor, 0 0.5px currentColor, 0 -0.5px currentColor; }"],
  ["svg-dilate-0.5", "SVG filter: feMorphology dilate 0.5", face("schoolbell-regular.woff2"),
    "\n.chalkduster { filter: url(#dilate); }", 0.5],
  ["svg-dilate-1", "SVG filter: feMorphology dilate 1", face("schoolbell-regular.woff2"),
    "\n.chalkduster { filter: url(#dilate); }", 1],
];

for (const [slug, label, f, extra, dilate] of VARIANTS) {
  const cardCss = noChalkduster(base.cardCss.replace(FACE, f)) + extra;
  const add = dilate ? DILATE(dilate) : "";
  writeFileSync(`public/scratch/bc-${slug}.json`, JSON.stringify({
    ...base, designName: `BC ${label}`, cardCss, frontHtml: add + base.frontHtml, backHtml: add + base.backHtml,
  }, null, 2));
}
writeFileSync("public/scratch/variants.json", JSON.stringify(VARIANTS.map(([slug, label]) => ({ slug, label }))));
console.log(`${VARIANTS.length} variants written`);
