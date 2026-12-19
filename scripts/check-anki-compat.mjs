// Check every built-in theme's CSS against the engines Anki renders cards in.
// Fails (exit 1) on CSS that some Anki app does not support, unless listed in
// compat/accepted.json. Partial support is printed as a warning.
//   node scripts/check-anki-compat.mjs [--verbose]
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ANKI_TARGETS } from "../compat/anki-targets.js";
import { findUnsupported } from "../compat/checkCss.js";
import { classify, versionRange } from "../compat/report.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const verbose = process.argv.includes("--verbose");
const { accepted } = JSON.parse(readFileSync(resolve(root, "compat/accepted.json"), "utf8"));
const labels = Object.fromEntries(ANKI_TARGETS.map((t) => [t.id, t.label]));

const themes = readdirSync(resolve(root, "public"))
  .filter((f) => f.endsWith(".json") && f !== "dummy_card_data.json")
  .sort();

const all = { errors: [], known: [], warnings: [] };
for (const file of themes) {
  const theme = file.slice(0, -5);
  const css = JSON.parse(readFileSync(resolve(root, "public", file), "utf8")).cardCss || "";
  const result = classify(theme, await findUnsupported(css, ANKI_TARGETS), accepted);
  for (const k of Object.keys(all)) all[k].push(...result[k]);
}

const line = (e) =>
  `  ${e.theme}: ${e.title} (line ${e.line}) — ${labels[e.target]}: ${versionRange(e.browsers)}` +
  (e.note ? `\n      ${e.note}` : "");
const unique = (list) => [...new Map(list.map((e) => [`${e.theme}|${e.feature}|${e.target}`, e])).values()];

console.log(`Checked ${themes.length} themes against: ${ANKI_TARGETS.map((t) => `${t.label} (${t.query})`).join("; ")}\n`);
if (all.errors.length) {
  console.log(`✗ ${all.errors.length} unsupported use(s):`);
  all.errors.forEach((e) => console.log(line(e)));
  console.log("\n  Fix the theme, or add an entry with a reason to compat/accepted.json.\n");
}
const known = unique(all.known);
console.log(`• ${known.length} accepted gap(s) (compat/accepted.json)${verbose ? ":" : " — run with --verbose to list"}`);
if (verbose) known.forEach((e) => console.log(`${line(e)}\n      accepted: ${e.reason}`));
const warnings = unique(all.warnings);
console.log(`• ${warnings.length} partial-support warning(s) to review by hand${verbose ? ":" : ""}`);
if (verbose) warnings.forEach((e) => console.log(line(e)));
if (!all.errors.length) console.log("\n✓ No unsupported CSS outside the accepted list.");
process.exit(all.errors.length ? 1 : 0);
