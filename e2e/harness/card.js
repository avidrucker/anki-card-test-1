import { renderCard } from "../../src/domain/template.js";
import { noteToFields, typeAnswerInput } from "../../src/domain/sampleNote.js";
import { ENVIRONMENTS, SAMPLE_MARKUP_CSS } from "./environments.js";

const params = new URLSearchParams(location.search);
const env = ENVIRONMENTS[params.get("env") ?? "desktop"];
const side = params.get("side") === "front" ? "front" : "back";
const cardIndex = Number(params.get("card") ?? 1);
const base = import.meta.env.BASE_URL;

async function fetchJson(path) {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`${res.status} for ${path}`);
  return res.json();
}

async function main() {
  const [design, notes] = await Promise.all([
    // (scratch branch) allow a design in a subfolder: encode each path segment
    fetchJson(params.get("design").split("/").map(encodeURIComponent).join("/") + ".json"),
    fetchJson("dummy_card_data.json"),
  ]);
  const note = notes[Object.keys(notes)[cardIndex]];
  const card = renderCard(
    { front: design.frontHtml, back: design.backHtml, fields: noteToFields(note) },
    { typeAnswer: typeAnswerInput }
  );

  // Relative media paths (fonts, images) resolve to the app's public/ folder,
  // as they resolve to the collection's media folder in Anki.
  const baseEl = document.createElement("base");
  baseEl.href = new URL(base, location.href).href;
  document.head.prepend(baseEl);

  document.documentElement.className = env.htmlClass;
  const envStyle = document.createElement("style");
  envStyle.id = "env-css";
  envStyle.textContent = env.css + SAMPLE_MARKUP_CSS;
  const cardStyle = document.createElement("style");
  cardStyle.id = "card-css";
  cardStyle.textContent = design.cardCss || "";
  document.head.append(envStyle, cardStyle); // card CSS after the app's, as in Anki
  document.body.className = env.bodyClass;
  document.body.innerHTML = env.wrap(card[side]);
  document.documentElement.dataset.rendered = "true";
}

main().catch((err) => {
  document.body.textContent = `Harness error: ${err.message}`;
  document.documentElement.dataset.error = err.message;
});
