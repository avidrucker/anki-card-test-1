# Concerns

`claims-data/` holds records of claims about this project and how sure we
are of them. This file lists **concerns**: specific risks that something
the project ships, or is about to ship, is wrong, and that haven't been
settled yet.

A concern is not a task list. Each one names what is at risk, the evidence,
what would settle it, and whether it blocks anything. A concern is closed
by evidence (a test, or a check recorded in
[compat/VERIFY_IN_ANKI.md](../compat/VERIFY_IN_ANKI.md)) or by a change that
makes it moot. A closed concern stays in the file with its outcome.

Fields: **Status** (open / closed), **Raised** (date and where), **Affects**,
**Concern**, **Evidence so far**, **Settles it**, **Blocks**, **Outcome**.

## CON-1. Anki may delete a font that only CSS uses

- **Status:** open
- **Raised:** 2026-12-24, in the review of #11 (comment on #11).
- **Affects:** #11. Blackboard and Chalk's `@font-face` loads
  `url(SchoolbellChalk.woff2)` from the collection's media folder first, and
  jsDelivr second.
- **Concern:** Anki's **Tools → Check Media** lists media files that no
  note uses as unused, and offers to delete them. A font that only a note
  type's CSS uses counts as unused unless its name starts with `_`. So a
  user who runs Check Media and deletes unused files loses
  `SchoolbellChalk.woff2`. The card then falls back to jsDelivr, so it
  works only online.
- **Evidence so far:** Anki's source (ankitects/anki at `fd8bcb4`),
  `rslib/src/media/check.rs`:
  - `check_media_references` collects references only from each note's
    fields (`fix_and_extract_media_refs`) and from LaTeX in them. It never
    reads note type CSS or templates.
  - `UnusedAndMissingFiles::new` lists a file as unused when
    `!file.starts_with('_') && !references.contains_key(&file)` (line 580).

  Not yet seen in a real Anki: item A8, point 2, in
  [compat/VERIFY_IN_ANKI.md](../compat/VERIFY_IN_ANKI.md).
- **Settles it:** source half settled (above). A8 point 2 confirms it in Anki.
- **Blocks:** proposed: blocks merging #11 until the font is renamed.
- **Fix proposed:** rename the file to `_SchoolbellChalk.woff2` in #11, and
  update the `@font-face` (`url(_SchoolbellChalk.woff2)` and the jsDelivr
  URL) and the licence file name to match. The rename is safe even if A8
  turns out differently: Check Media keeps `_` files either way.
- **Outcome:** —

## CON-2. Anki may delete 13 media files that designs use only from CSS

- **Status:** open
- **Raised:** 2026-12-25, in the review of #11 (finding N3).
- **Affects:** 10 built-in designs on `main` at `de5aec6`. Each loads files
  from the collection's media folder through `url(...)` in its CSS (first,
  with a jsDelivr URL as fallback for most). None of the 13 files' names
  starts with `_`:

  | Design | Files |
  |---|---|
  | Beach Night Poster | `beach_night.png` |
  | Blackboard and Chalk | `Chalkduster.woff`, `bg_blackboard_l_opt.jpg` |
  | Blueprint Theme | `sketch_lines.jpg` |
  | Classic Apple | `ChicagoFLF.ttf`, `Swatch.svg`, `macmouse.png`, `macmouse_pointer.png` |
  | Da Vinci Sketch | `bg_parchment_l_opt.jpg`, `sketch_lines.jpg` |
  | Game Menu UI | `pointer.svg` |
  | Index Card | `sketch_lines.jpg` |
  | Ink on Ricepaper | `rice-paper-2.png` |
  | Starry Night Poster | `bg_starry_night.jpg` |
  | Stormy Night Poster | `cloudy_sky.jpg` |

  (`Chalkduster.woff` is removed by #11.)
- **Concern:** the same mechanism as CON-1, for these files. Check Media lists
  a media file as unused unless a note field refers to it or its name
  starts with `_`. Note type CSS is not read. A user who deletes unused
  media loses these files. The designs then work only online, through
  their jsDelivr fallbacks (where they have one), or lose those fonts and
  images.
- **Evidence so far:**
  - The list above: a scan of each design's `cardCss`, `frontHtml` and
    `backHtml` for `url(...)` values that aren't `http(s):`, `data:`, `#` or
    `/` URLs.
  - The mechanism: Anki's source, as cited in CON-1 (`rslib/src/media/check.rs`
    at `fd8bcb4`).
  - Not checked: whether every design has a working jsDelivr fallback for
    every file, and how each design looks without them. Not seen in a real
    Anki.
- **Settles it:** research ticket #21 (testing and evidencing this), and
  its checks in a real Anki.
- **Blocks:** nothing yet.
- **Outcome:** —

## CON-3. Anki may delete an image a design uses only from its templates

- **Status:** open
- **Raised:** 2026-12-25, while writing research ticket #21.
- **Affects:** Glowing Blue Circuits on `main` at `de5aec6`. Both its front and
  back templates draw their background with
  `<img class="background-image" src="blue_circuits.jpg" />`, from the
  collection's media folder. No note field refers to the file and its name
  doesn't start with `_`.
- **Concern:** the same Check Media mechanism as CON-1 and CON-2, reached through
  a template instead of CSS. A user who deletes unused media loses
  `blue_circuits.jpg`. Unlike most CON-2 files, an `<img src>` has no jsDelivr
  fallback, so the background is then missing online too, not only offline.
- **Evidence so far:**
  - The reference: the design's `frontHtml` and `backHtml`.
  - The mechanism: Anki's source, as cited in CON-1. Check Media collects
    references from note fields only, so a template's `src` is not counted.
  - Checked and excluded: Code Rain's back template mentions
    `code_rain.jpg`, but only inside an HTML comment, and the file isn't in
    `public/`, so it isn't a use.
  - Not seen in a real Anki.
- **Settles it:** research ticket #21 (question 3 lists every reference
  route; question 1 tests templates as well as CSS).
- **Blocks:** nothing yet.
- **Outcome:** —

## CON-4. Two designs remove an SVG filter with an empty `url("")`, not `filter: none`

- **Status:** open
- **Raised:** 2026-12-27, while writing issue #35; researched in #36.
- **Affects:** 8 Bit Console (`.image-wrapper:hover` and `.image-wrapper:hover *`
  set `filter: url("")` over `.image-wrapper { filter: url(#colorFilter) }`) and
  Blackboard and Chalk (`.chalk-filter-hide:hover { filter: url("") }` over
  `.chalk-filter { filter: url(#chalkEffect) }`).
- **Concern:** the hover effect depends on how engines handle an empty filter
  reference, an error-handling path, instead of the explicit `filter: none`. If an
  engine handled it differently, the image could keep its filter or, as old
  Gecko did for broken filter references, not be drawn at all.
- **Evidence so far:**
  - History: 8 Bit Console first used `filter: url(); /* intentionally left blank */`
    on `.image-wrapper img:hover`; commit `24141c9` (2024-07-30) changed it to
    `url("")` on `.image-wrapper:hover`. Blackboard and Chalk added its rule in
    `04c2c5d` (2024-08-05). Neither commit says why `url("")` was chosen.
  - Specs: CSS Values 3 says an empty `url()` resolves to an invalid resource
    (like `about:invalid`); Filter Effects says a filter reference to a
    non-existent object, or one that is not a `<filter>`, renders as if `filter`
    were `none`. Both routes end at "no filter".
  - Measured, headless Chrome 159 (`e2e/filter-empty-url.spec.js`): for
    8 Bit Console, hover with `url("")` restores the unfiltered pixels (max channel
    difference ≤ 3), `filter: none` renders identically (difference 0), and the red
    arm (hover keeping `url(#colorFilter)`) does not restore them. Served from an
    http origin, `url("")` makes no extra network request; the control `url()`
    with a real path does. Computed value stays `url("")`.
  - Not measured: Chromium 140 (Anki desktop 26.11), WebKit (AnkiMobile), Firefox.
    Blackboard and Chalk's case cannot be measured by pixels because its filter
    changes no pixels as shipped (CON-5).
- **Settles it:** the same test in WebKit (css-features-demo issue 2 sets up
  Playwright WebKit) and in Anki (issue #32). If they match Chrome, `url("")`
  works but `filter: none` is the clearer equivalent.
- **Blocks:** nothing.
- **Fix proposed:** replace `url("")` with `filter: none` in both designs, in its
  own issue, guarded by `e2e/filter-empty-url.spec.js` ("compare" arm).
- **Outcome:** —

## CON-5. Blackboard and Chalk's `#chalkEffect` filter changes no pixels

- **Status:** open
- **Raised:** 2026-12-27, while researching #36; research ticket #38.
- **Affects:** Blackboard and Chalk: every element with `.chalk-filter` (audio
  button, type-in box, hint links, term, reading, image wrapper).
- **Concern:** the chalk texture the filter is meant to give may not appear at
  all, so the design may not look as intended.
- **Evidence so far:** headless Chrome 159, 72px text: the shipped filter changes
  no pixel by more than 1 of 255. Controls prove the filter is live:
  `operator="out"` or `tableValues="0 0 0"` change 7095 pixels; `baseFrequency="0.05"`
  changes 1217. Recorded in `e2e/filter-empty-url.spec.js` ("finding (CON-5)").
  Hypothesis (not verified): at `baseFrequency="1"` the noise alpha stays in the
  middle third, which the `0 1 0` table maps to fully opaque.
- **Settles it:** #38 (other engines, history, and which values give a visible texture).
- **Blocks:** nothing.
- **Outcome:** —

## CON-6. Designs lose their layout offline because they load Tachyons (and fonts) from the web

- **Status:** open
- **Raised:** 2026-12-27, by Agent Raspberry, from the issue 21 question 4 research run.
- **Affects:** the 17 built-in designs that `@import` Tachyons from unpkg, and
  those that load Google Fonts. In Anki on a device with no network, the
  imports fail.
- **Concern:** offline, these designs lose their layout, not only their
  fonts. Centring, spacing and the card frame collapse, and Beach Night
  Poster renders almost blank. This holds even when all of a design's local
  media files are present.
- **Evidence so far:** `e2e/research/design-without-media.research.js`, run
  2026-12-27 on Chrome (local), phone and desktop pages:
  - With the local files present and nothing loaded from the network, the
    Beach, Starry and Stormy Night Posters differ from normal in 94–100% of
    pixels. Their local files make no difference offline (0%).
  - Stormy Night Poster loads no Google Fonts, only Tachyons from the web,
    and still collapses. So losing Tachyons alone is enough to break its
    layout.
  - Which designs depend on Tachyons for layout, rather than only using a
    few classes, is not yet isolated. The run blocks Tachyons and fonts
    together.
  - Not seen in a real Anki (item A9 in `compat/VERIFY_IN_ANKI.md`).
- **Settles it:** a research run that blocks Tachyons and Google Fonts
  separately; then A9 on a real device.
- **Blocks:** nothing yet. Bears on issue 23 (a permanent CDN location) and
  issue 24 (an offline download), whose remedies would have to include
  Tachyons and fonts, not only local media.
- **Outcome:** —

## CON-7. A background listed as "local file, then jsDelivr copy" is two layers, not a fallback

- **Status:** open
- **Raised:** 2026-12-27, by Agent Raspberry, while comparing fixes for issue 21 (question 5).
- **Affects:** Beach Night Poster, Ink on Ricepaper, Starry Night Poster and
  Stormy Night Poster. Each has `background-image: url(<file>),
  url(https://cdn.jsdelivr.net/…/<file>)`.
- **Concern:** a comma-separated `background-image` paints every image as a
  separate layer; it is not a fallback list (unlike `@font-face` `src`).
  So the browser loads both copies, and draws both when both load. The
  design's normal look then depends on both layers being present. Docs
  and research so far (including the Q4 write-up) called these
  "fallbacks".
- **Evidence so far:** Ink on Ricepaper's image has transparency. With its
  local file missing and the jsDelivr copy loading, its card changed
  54–67% of pixels in the Q4 research run
  (`e2e/research/design-without-media.research.js`), although the same
  image still loaded. The three posters' images are opaque, so losing one
  layer showed 0% change.
- **Settles it:** a check that each of the four designs requests both URLs
  when both are available, and the Q4 run repeated with only the jsDelivr
  copy missing.
- **Blocks:** nothing; bears on the fix options for CON-1 to CON-3 (issue 21).
- **Outcome:** —

## CON-8. Code Rain's play-button hover and press rules never apply

- **Status:** open
- **Raised:** 2026-12-27, while writing the interaction tests for #35 (PR #42).
- **Affects:** Code Rain. Its CSS has `.grow-custom > *:hover, .grow-custom > *:focus`
  (scale 1.05) and `.grow-custom > *:active` (scale 0.9), but its templates put
  `{{audio}}` in a `<p>` without the `grow-custom` class.
- **Concern:** the play button may be meant to grow on hover and shrink on press,
  as in the designs that share these rules, and does not.
- **Evidence so far:** layer 1 of `e2e/interactions.spec.js` measures no style
  change on hover or press of Code Rain's play button (front and back), and the
  front template's audio wrapper has classes `ma0 f2 z-1 pointer dib mr-auto
  relative glowing-text append-play-btn-text`. Whether the missing class is
  intended is not known.
- **Settles it:** research issue #47 (red-green test of the cause, and history), then Avi decides whether Code Rain's play button should grow.
- **Blocks:** nothing.
- **Outcome:** —

## CON-9. Beach Night and Starry Night Poster's `.show-on-hover` rule matches nothing on the back

- **Status:** open
- **Raised:** 2026-12-27, while writing the interaction tests for #35 (PR #42).
- **Affects:** Beach Night Poster and Starry Night Poster: `.show-on-hover:hover`
  sets opacity, but no element on the back side has the class. (Stormy Night
  Poster uses it on the picture.)
- **Concern:** the rule may be left over, or the picture may be meant to fade in
  on hover, as in Stormy Night Poster, and does not.
- **Evidence so far:** a script that matched each interaction rule's selector
  against the rendered back side found 0 elements for `.show-on-hover` in these
  two designs; layer 1 measures no style change on hovering their picture.
- **Settles it:** research issue #48 (selector-match test with control, and history), then Avi decides whether the picture should react to hover there.
- **Blocks:** nothing.
- **Outcome:** —
