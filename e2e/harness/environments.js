import { SAMPLE_MEDIA_CSS } from "../../src/domain/sampleNote.js";
// The page around a card in each Anki app, so goldens and responsive checks
// see a design the way the app shows it. The CSS restates the layout rules of
// each app's own stylesheet (values and sources below); it is not a copy.

export const ENVIRONMENTS = {
  // Anki desktop reviewer, light theme. Sources (ankitects/anki, 26.11):
  // qt/aqt/webview.py stdHtml + standard_css, qt/aqt/data/web/css/webview.scss,
  // ts/reviewer/reviewer.scss, qt/aqt/reviewer.py (#qa), ts/lib/sass/_vars.scss.
  desktop: {
    label: "Anki desktop",
    htmlClass: "",
    bodyClass: "card card1",
    css: `
:root { --canvas: #f5f5f5; --fg: #020202; }
* { box-sizing: content-box; }
html { font-family: sans-serif; }
body {
  color: var(--fg); background: var(--canvas); overscroll-behavior: none;
  margin: 20px; overflow-wrap: break-word;
  background-size: cover; background-repeat: no-repeat;
  background-position: top; background-attachment: fixed;
}
hr { background-color: #737373; margin: 1em 0; border: none; height: 1px; }
img { max-width: 100%; max-height: 95vh; }
li { text-align: start; }
pre { text-align: left; }
#typeans { width: 100%; box-sizing: border-box; line-height: 1.75; }
button { margin: 1em 0.5em; }
`,
    wrap: (html) => `<div id="qa" dir="auto">${html}</div>`,
  },

  // AnkiDroid card viewer. Sources (ankidroid/Anki-Android):
  // AnkiDroid/src/main/assets/card_template.html and flashcard.css. The WebView
  // does not enable useWideViewPort, so pages lay out at the device width.
  ankidroid: {
    label: "AnkiDroid",
    htmlClass: "mobile android linux js",
    bodyClass: "card card1 chrome",
    css: `
body {
  margin: 0; padding: 0; overflow-wrap: break-word;
  background-size: cover; background-repeat: no-repeat;
  background-position: top; background-attachment: fixed;
}
li { text-align: start; }
pre { text-align: left; }
video { max-width: 100%; }
#content { margin: 0.5em; }
#typeans { width: 100%; box-sizing: border-box; }
.chrome img { max-width: 100%; max-height: 90%; }
`,
    wrap: (html) => `<div id="content" dir="auto">${html}</div>`,
  },
};

// The designer's sample notes render audio as <audio class="dn"> plus a
// .play-button (src/domain/sampleNote.js), and the designer preview supplies
// these rules for that markup (Tachyons' .dn and src/preview/frameDocument.js).
// Real Anki renders [sound:…] as its own replay button instead, so this markup
// is the designer's, not Anki's; it is styled the same way here so the harness
// matches what the designer shows. Scoped to that markup only: a design's own
// use of Tachyons classes gets no help here, as in Anki.
export const SAMPLE_MARKUP_CSS = `
${SAMPLE_MEDIA_CSS}
.play-button {
  color: inherit; background-color: transparent; border: none; z-index: inherit;
  cursor: inherit; text-shadow: inherit; line-height: inherit;
}
`;

/** Screen sizes to check. Goldens use the first size of each environment. */
export const VIEWPORTS = {
  desktop: [
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1920", width: 1920, height: 1080 },
    { name: "desktop-narrow-800", width: 800, height: 600 },
  ],
  ankidroid: [
    { name: "phone-412", width: 412, height: 915 }, // e.g. Pixel 7
    { name: "phone-360", width: 360, height: 780 }, // small Android
    { name: "tablet-800", width: 800, height: 1280 },
  ],
};
