// Turns a sample note from dummy_card_data.json into Anki-style fields
// (name → HTML string), the form the template engine works with.
//
// The sample data stores media as lists/paths; Anki stores them as HTML or
// [sound:…] tags in field text. This adapter produces the HTML the designer
// has always shown for them.

/**
 * CSS the sample audio markup needs, supplied with the markup rather than by
 * the design: the <audio> element is hidden and played by its ▶ button.
 * (It used to rely on Tachyons' .dn, which the preview no longer loads unless
 * the design imports it.)
 */
export const SAMPLE_MEDIA_CSS = "audio.dn { display: none; }";

const audioHtml = (sources) =>
  sources
    .map(
      (src, index) =>
        `<audio class="dn" id="audio${index}" src="${src}" controls ></audio>` +
        `<button class="play-button" onclick="document.getElementById('audio${index}').play()">▶</button>`
    )
    .join("");

// Index 0 of the sample data holds the raw placeholders ("{{picture}}") so a
// design can be previewed as a bare template; keep those as text.
const isPlaceholder = (value, name) => value === `{{${name}}}`;

function fieldValue(name, value) {
  if (value === null || value === undefined) return "";
  if (name === "audio" && Array.isArray(value)) return audioHtml(value);
  if (name === "Tags" && Array.isArray(value)) return value.join(", ");
  if (name === "picture") {
    if (value === "" || isPlaceholder(value, name)) return value;
    return `<img src="${value}" />`;
  }
  return Array.isArray(value) ? value.join(", ") : String(value);
}

/** @returns {Record<string, string>} */
export function noteToFields(note) {
  return Object.fromEntries(Object.entries(note).map(([name, value]) => [name, fieldValue(name, value)]));
}

/**
 * The designer's stand-in for Anki's type-in-the-answer box. A design can set
 * its placeholder text with <div id="input-container" placeholder="…">.
 */
export function typeAnswerInput(_field, template) {
  const match = template.replace(/\s+/g, " ").match(/<div id="input-container".*?placeholder="([^"]+)"/);
  const placeholder = match ? ` placeholder="${match[1]}"` : "";
  return `<input type="text" id="typeans" class="input-field"${placeholder} />`;
}
