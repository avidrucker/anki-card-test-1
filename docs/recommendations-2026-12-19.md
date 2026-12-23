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
| 1 | Merge PR #3; run CI with `update_snapshots`; review and merge the goldens branch it pushes | Done: #3 merged; goldens from CI run 50453017600 matched all 116 images in a fresh CI run and were merged (#4) |
| 2 | Memoize the CodeMirror extensions; keep `@import` rules in their own `<style>` that changes only when the imports change. Each with a red/green test | Done (#5) |
| 3 | Load Prettier on first use; remove the duplicate Tachyons, the unused highlight.js CSS and dependencies (and `test.cjs`/`express`, if you no longer use it) | Done (#5 Prettier, highlight.js; #7 Tachyons loaded only where used). `express`/`test.cjs` kept pending a decision |
| 4 | Prefix localStorage keys with the app name (migrating existing saved work); decide how far to restrict scripts in imported designs | Done (#6): prefixed keys with migration; scripts dialog (load with / without scripts) |
| 5 | Split `App.jsx` into components with a shared tab list; generate the design catalog from `public/`; add small ports (catalog, formatter, file import/export, clipboard) so those flows can be unit-tested | Done (#8) |
| 6 | One module for the design file format, with a version number | Done (#9): `src/domain/designFormat.js`, formatVersion 1 |
| 7 | Later: model note types the way Anki does, and add export to Anki | Started: export model and rules in docs/spec/anki-export.md |
| 8 | Convert theme fonts to WOFF2 split by unicode range; check the Chalkduster licence | Unifont done (#7: 3.2 MB → 134 KB for the sample card). Chalkduster licence still to check |
| 9 | Deploy to GitHub Pages from CI when `main` passes (today `pnpm run deploy` is run by hand) | Done (#10) |

### Note on step 3: Tachyons (resolved in #7)

The app bundles Tachyons into its own stylesheet *after* its other CSS (`main.jsx`
imports it last), so where Tachyons and the app's CSS conflict, Tachyons
currently wins. Sharing one file with the preview frame means loading it as a
separate stylesheet, which changes its position in the cascade and could
change the designer's look. Worth doing once the designer-preview goldens
(merged in #4) are in place to catch any change; the saving is ~14 KB gzip, cached
after the first visit.

## CSS `@layer` (cascade layers): evaluated, not recommended for card CSS yet

Checked 2026-12-19:

1. **Layered rules lose to every unlayered rule, whatever their specificity.**
   Anki's and AnkiDroid's built-in card CSS is unlayered. In Chrome: with
   AnkiDroid's `body.chrome img { max-height: 90% }` on the page, a theme's
   `.wrap .pic img { max-height: none }` gives `max-height: none` unlayered
   (control) and `90%` inside `@layer theme { … }` (prove). Putting a theme's
   rules in a layer makes the fights with Anki's defaults worse, not better.
2. **Not supported by AnkiMobile's oldest iOS.** `pnpm check:anki`'s checker
   reports `css-cascade-layers` missing on `ios_saf 15.2-15.3` (AnkiMobile
   supports iOS 15.2+; Safari added layers in 15.4) for any `@layer` block or
   `@import … layer(…)`, and nothing for the same CSS without layers. Those
   engines drop the whole layer block, and an `@import … layer()` is dropped
   entirely, so a layered Tachyons import would vanish there.
3. **Where layers could help:** demoting a third-party import below the
   theme (`@import url(tachyons) layer(vendor)`) so theme rules beat it without
   specificity tricks; and organising the designer app's own CSS (reset,
   Tachyons, app). Neither is needed today.

Rule to follow for card CSS: don't use `@layer` while AnkiMobile supports
iOS 15.2–15.3, and even then keep the theme's own rules unlayered so they can
still beat Anki's defaults. For low-specificity defaults inside a theme,
`:where(…)` (Safari 14+) does the job without layers.

## Lighthouse (2026-12-19, production build, after #7)

| | before | after |
|---|---|---|
| Performance (mobile / desktop) | 93 / 100 | 93 / 100 |
| Accessibility | 89 | 96 |
| Best practices | 96 | 96 |
| SEO | 90 | 100 |

The test environment blocks jsDelivr and Google Fonts, so these scores never
included the 3.2 MB font that the font split removed. Remaining findings:
the Monokai editor theme's pink (3.9:1 contrast), ~98 KB of unused
JavaScript at start (mostly CodeMirror), mobile LCP 2.9 s on simulated slow 4G.
