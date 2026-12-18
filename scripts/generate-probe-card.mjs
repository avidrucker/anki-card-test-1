// Generate the Anki compatibility probe card from the built-in themes' CSS.
//   node scripts/generate-probe-card.mjs
// Writes compat/probe/: front.html, back.html, styling.css (paste into Anki)
// and probe.html (open in any browser). Not a designer design: the designer's
// preview does not run template scripts, while Anki does.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { collectFeatures, buildProbeTemplates, buildProbePage } from "../compat/probe.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "compat/probe");
mkdirSync(out, { recursive: true });

const stylesheets = readdirSync(resolve(root, "public"))
  .filter((f) => f.endsWith(".json") && f !== "dummy_card_data.json")
  .sort()
  .map((f) => JSON.parse(readFileSync(resolve(root, "public", f), "utf8")).cardCss || "");

const features = collectFeatures(stylesheets);
const templates = buildProbeTemplates(features);

writeFileSync(resolve(out, "front.html"), templates.front + "\n");
writeFileSync(resolve(out, "back.html"), templates.back + "\n");
writeFileSync(resolve(out, "styling.css"), templates.css + "\n");
writeFileSync(resolve(out, "probe.html"), buildProbePage(templates) + "\n");
console.log(`Probe covers ${features.declarations.length} declarations, ${features.selectors.length} selectors, ` +
  `${features.media.length} media queries, ${features.atRules.length} at-rules (from ${stylesheets.length} themes).`);
