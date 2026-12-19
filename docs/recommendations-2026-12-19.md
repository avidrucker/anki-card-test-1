# Recommendations — performance, architecture, domain model (2026-12-19)

Findings from a review of the `review-fixes` branch (PR #3). Measurements were
taken on a production build (`vite build` + `vite preview`) in Chrome for
Testing 158, at normal CPU speed and with CPU throttled 4× (Chrome DevTools
`Emulation.setCPUThrottlingRate`) as a stand-in for a mid-range phone.
Network was the offline test routing from `e2e/support/offline.js`, which
disables the HTTP cache.

## Current state (measured)

| Measurement | 1× CPU | 4× CPU |
|---|---|---|
| Cold load until the preview shows the card | 328 ms | 730 ms |
| Switching design | 70–160 ms | 156–347 ms |
| Keystroke → preview updated, median | 17–20 ms | 44–56 ms |
| Keystroke → preview updated, 95th percentile | 26 ms | 62–112 ms |
| JavaScript downloaded at start | 1.09 MB (361 KB gzip) | |

Overall the app is responsive today. The problems below are wasted work and
download size, not visible lag at current theme sizes.

### Findings

1. **CodeMirror reconfigures on every keystroke.** `App.jsx` passes a new
   `extensions` array on every render; `@uiw/react-codemirror` 4.23 dispatches
   `StateEffect.reconfigure` whenever that prop changes identity. Measured: 10
   keystrokes → 11 reconfigurations. With the array memoized on `activeTab`:
   0. No typing-latency difference was measurable at current theme sizes.
2. **Every CSS edit reloads the design's web fonts.** The preview replaces the
   whole `<style>` text, so `@import`ed font stylesheets are fetched and the
   font faces recreated. Measured (cache disabled): Halftone Comics' Bangers
   face was loaded before an edit (control) and not loaded on the next frame
   after each of 5 CSS edits. With a normal browser cache the reload is
   faster, but a flash is still likely; not verified in a real browser.
3. **Download size.** Prettier (standalone + HTML + PostCSS plugins, ~112 KB
   gzip) is loaded at start but only used when an editor loses focus.
   Tachyons is bundled twice (the app's stylesheet and the preview's copy).
   `App.jsx` imports the `highlight.js` Monokai stylesheet, but nothing uses
   highlight.js (CodeMirror does the highlighting), and
   `highlightjs-line-numbers.js` is not imported anywhere. `express` is used
   only by `test.cjs`, a hand-run static server for `build/` that
   `vite preview` already covers.
4. **Large theme fonts.** `UnifontMedium.woff` is 3.2 MB and
   `Chalkduster.woff` 1.4 MB, both WOFF (not WOFF2), each loaded whole.
   Chalkduster is an Apple-bundled font: check whether redistributing it is
   allowed.
5. **Session saving** writes all 8 localStorage values on every edit; measured
   total 14 ms across 41 keystrokes. Not a problem today.

## Architecture (current)

Not hexagonal. The closest description is *functional core, imperative shell*,
partly done:

- **Core, pure and tested:** `src/domain/template.js` (Anki's template
  semantics), `src/domain/sampleNote.js`, `src/designer/designerState.js`
  (reducer). `src/designer/session.js` takes its storage as a parameter — the
  one real port/adapter.
- **Shell:** `src/App.jsx` (559 lines) calls `fetch`, `FileReader`, the
  clipboard API, Prettier and download code directly, and contains the header,
  five copies of the tab button, and the About dialog.
- **Design catalog:** the list of designs is hard-coded in `App.jsx`; adding a
  theme means adding a JSON file *and* editing code.

## Domain model (current)

DDD vocabulary without DDD's tactical patterns, which suits an app this size.
Four areas can be named: Anki rendering, design editing, compatibility
checking, sample data. Gaps:

- **The design file format is defined in four places:** reading
  (`toDesign`), export (`saveDesignToJSON`), the session store, and
  `scripts/generate-themes.mjs`. The format has no version number.
- **Different model from Anki's.** In Anki a note type has its own field list
  and several card templates sharing one stylesheet. Here a design is one
  template bound to fixed sample fields. Matching Anki's model is what would
  enable exporting directly to Anki.

## Risks (current)

- **Imported designs run with the app's privileges.** The preview iframe has
  `allow-scripts allow-same-origin`, so an imported design's scripts can reach
  the app (documented in `src/preview/frameDocument.js`).
- **Shared storage origin.** GitHub Pages serves all of `avidrucker.github.io`
  from one origin, so every Pages project shares one localStorage. This app's
  keys have generic names (`cardCss`, `frontHtml`, …).

## Recommended steps, in order

| # | Step | Status |
|---|---|---|
| 1 | Merge PR #3; run CI with `update_snapshots`; review and merge the goldens branch it pushes | |
| 2 | Memoize the CodeMirror extensions; keep `@import` rules in their own `<style>` that changes only when the imports change. Each with a red/green test | |
| 3 | Load Prettier on first use; remove the duplicate Tachyons, the unused highlight.js CSS and dependencies (and `test.cjs`/`express`, if you no longer use it) | |
| 4 | Prefix localStorage keys with the app name (migrating existing saved work); decide how far to restrict scripts in imported designs | |
| 5 | Split `App.jsx` into components with a shared tab list; generate the design catalog from `public/`; add small ports (catalog, formatter, file import/export, clipboard) so those flows can be unit-tested | |
| 6 | One module for the design file format, with a version number | |
| 7 | Later: model note types the way Anki does, and add export to Anki | |
| 8 | Convert theme fonts to WOFF2 split by unicode range; check the Chalkduster licence | |
| 9 | Deploy to GitHub Pages from CI when `main` passes (today `npm run deploy` is run by hand) | |
