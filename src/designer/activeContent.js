// Finding and removing the parts of a card template that can run code.
//
// The preview frame runs a design's scripts with the designer's own
// privileges (see src/preview/frameDocument.js), so a design imported from
// a file is checked first. The user then chooses to load it as it is, or
// without its active content.
//
// This removes what a template can use to run JavaScript in a browser:
//   - <script> elements
//   - event-handler attributes (onclick, onerror, onload, ...)
//   - URLs with the javascript:, vbscript: or data:text/html scheme
//   - srcdoc (a frame with its own document)
//   - <meta http-equiv="refresh"> (navigates the frame)
//   - SVG <animate>/<set> that change an href (can set a javascript: URL)
// Everything else, including other SVG animation, <iframe>s with ordinary
// URLs, comments and Anki {{Field}} syntax, is kept.

const SCRIPT_URL = /^(?:javascript|vbscript|data:text\/html)/;
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const URL_VALUE_CHARS = /[\s\u0000-\u001f]/g; // browsers ignore these inside a URL scheme

/** @param {string} value */
function isScriptUrl(value) {
  return SCRIPT_URL.test(value.replace(URL_VALUE_CHARS, "").toLowerCase());
}

/**
 * Walk a template and report (and optionally remove) its active content.
 * @param {string} html
 * @param {boolean} remove
 * @returns {{ findings: string[], html: string }}
 */
function scan(html, remove) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const findings = [];
  const removeEl = (el, why) => { findings.push(why); if (remove) el.remove(); };

  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_ELEMENT);
  const elements = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) elements.push(n);

  for (const el of elements) {
    const tag = el.localName;
    if (tag === "script") { removeEl(el, "<script> element"); continue; }
    if (tag === "meta" && /refresh/i.test(el.getAttribute("http-equiv") || "")) {
      removeEl(el, '<meta http-equiv="refresh">'); continue;
    }
    if ((tag === "animate" || tag === "set") && /href$/i.test(el.getAttribute("attributeName") || "")) {
      removeEl(el, `<${tag}> changing an href`); continue;
    }
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      let why = null;
      if (name.startsWith("on")) why = `${name} handler on <${tag}>`;
      else if (name === "srcdoc") why = `srcdoc on <${tag}>`;
      else if (isScriptUrl(attr.value)) why = `script URL in ${name} on <${tag}>`;
      if (why) { findings.push(why); if (remove) el.removeAttribute(attr.name); }
    }
  }
  return { findings, html: remove && findings.length ? template.innerHTML : html };
}

/**
 * List the active content in a design's templates.
 * @param {{ frontHtml: string, backHtml: string }} design
 * @returns {string[]} one entry per finding, e.g. "onclick handler on <button>"
 */
export function findActiveContent(design) {
  return [...scan(design.frontHtml, false).findings, ...scan(design.backHtml, false).findings];
}

/**
 * The design without active content. Templates without any are returned
 * unchanged; others are re-serialized by the browser's HTML parser.
 * @template {{ frontHtml: string, backHtml: string }} D
 * @param {D} design
 * @returns {D}
 */
export function stripActiveContent(design) {
  return {
    ...design,
    frontHtml: scan(design.frontHtml, true).html,
    backHtml: scan(design.backHtml, true).html,
  };
}

/** Group findings for display: "3 × onclick handler on <button>". */
export function summarizeFindings(findings) {
  const counts = new Map();
  for (const f of findings) counts.set(f, (counts.get(f) || 0) + 1);
  return [...counts].map(([f, n]) => (n > 1 ? `${n} × ${f}` : f));
}
