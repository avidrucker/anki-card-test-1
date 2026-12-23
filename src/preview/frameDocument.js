import { SAMPLE_MEDIA_CSS } from "../domain/sampleNote";
// The HTML document that runs inside the sandboxed preview <iframe>.
//
// Card CSS and HTML are rendered in their own document, so theme CSS cannot
// style the designer (no :root / body / comma-selector leaks) and any CSS the
// browser accepts works unchanged (@media, @supports, nested braces, strings).
// Scripts are NOT isolated: the frame is same-origin (see CardPreview), so
// inline handlers in an imported design can still reach the app, as before.

export const MESSAGE = {
  READY: "card-preview:ready",
  RENDER: "card-preview:render",
  /** The frame has shown a render and finished loading its stylesheets, fonts and images. */
  SETTLED: "card-preview:settled",
};

// Styles the themes were designed against: until now the card was a <div>
// inside the designer page and inherited these. Kept so that moving to the
// frame does not change how any theme looks.
export const INHERITED_APP_CSS = `
:root {
  font-family: Inter, system-ui, Avenir, Helvetica, Arial, sans-serif;
  color-scheme: light dark;
  color: rgba(255, 255, 255, 0.87);
  background-color: #242424;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-text-size-adjust: 100%;
}
* { box-sizing: border-box; }
.invisible-scrollbar::-webkit-scrollbar { display: none; }
.invisible-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.play-button {
  color: inherit; background-color: transparent; border: none; z-index: inherit;
  cursor: inherit; text-shadow: inherit; line-height: inherit;
}
html, body { height: 100%; margin: 0; }
body { display: flex; flex-direction: column; }
`;

// Layout the old preview <div class="card flex-auto overflow-y-auto"> had.
const CARD_LAYOUT_CSS = `#card-root { flex: 1 1 auto; min-height: 0; overflow-y: auto; }`;

function frameScript() {
  const imports = document.getElementById("card-css-imports");
  const style = document.getElementById("card-css");
  const root = document.getElementById("card-root");
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    const data = event.data || {};
    if (data.type !== "__RENDER__") return;
    // Imports live in their own <style>: rewriting it re-fetches them. A
    // <style> fires "load" once its @imported stylesheets have loaded.
    let importsLoaded = Promise.resolve();
    if (imports.textContent !== data.imports) {
      importsLoaded = new Promise((resolve) => {
        imports.addEventListener("load", resolve, { once: true });
        imports.addEventListener("error", resolve, { once: true });
      });
      imports.textContent = data.imports;
      if (!/@import/.test(data.imports)) importsLoaded = Promise.resolve();
    }
    if (style.textContent !== data.css) style.textContent = data.css;
    if (root.innerHTML !== data.html) root.innerHTML = data.html;
    document.documentElement.dataset.renderId = String(data.renderId);
    if (!data.reportSettled) return;
    importsLoaded
      .then(() => {
        void document.body.offsetHeight; // lay out, so the fonts the text needs start loading
        return Promise.all([
          document.fonts.ready,
          ...[...root.querySelectorAll("img")].map((img) => (img.complete ? null : img.decode().catch(() => {}))),
        ]);
      })
      .then(() => window.parent.postMessage({ type: "__SETTLED__", renderId: data.renderId }, window.origin));
  });
  window.parent.postMessage({ type: "__READY__" }, window.origin);
}

/**
 * @param {object} opts
 * @param {string} opts.baseHref  absolute URL relative asset paths resolve against
 */
export function buildFrameDocument({ baseHref }) {
  const script = `(${frameScript.toString()})();`
    .replace("__RENDER__", MESSAGE.RENDER)
    .replace("__READY__", MESSAGE.READY)
    .replace("__SETTLED__", MESSAGE.SETTLED);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<base href="${baseHref}">
<style>${INHERITED_APP_CSS}${CARD_LAYOUT_CSS}${SAMPLE_MEDIA_CSS}</style>
<style id="card-css-imports"></style>
<style id="card-css"></style>
</head>
<body>
<div id="card-root" class="card"></div>
<script>${script}</script>
</body>
</html>`;
}
