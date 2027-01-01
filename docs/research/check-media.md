# Does Anki's Check Media treat CSS- and template-only media as unused?

Research for issue 21. Evidence for concerns CON-1, CON-2 and CON-3 in
`claims-data/CONCERNS.md`.

## Answer (questions 1 and 2 of issue 21)

**Yes.** Anki 26.11's own code, run through its Python package
(`pip install anki==26.11`) with no app, reports as **unused**:

- a media file used only from note type CSS (`url(...)`), and
- a media file used only from a card template (`<img src>`),

**unless its name starts with `_`.** An underscore name is never reported,
even when nothing uses it.

Run on 2026-12-25 by `compat/anki/test_check_media.py` (CI job `anki`, or
`pnpm test:anki` with the requirements installed):

| File | Referenced from | Reported unused |
|---|---|---|
| `css_plain.woff2` | note type CSS | **yes** |
| `_css_underscore.woff2` | note type CSS | no |
| `tmpl_plain.jpg` | template `<img src>` | **yes** |
| `_tmpl_underscore.jpg` | template `<img src>` | no |
| `field_plain.jpg` | a note field (control) | no |
| `orphan_plain.jpg` | nothing (control) | yes |
| `_orphan_underscore.jpg` | nothing | no |

The two controls show the check isn't simply reporting everything or
nothing. As a check that the tests can fail: in a copy where the "CSS-only"
and "template-only" files are also used in a note field, the tests for them
fail.

This matches what reading Anki's source suggested
(`rslib/src/media/check.rs` at `fd8bcb4`: references are collected from
note fields only, and `_` names are skipped).

## What this shows and doesn't

- **Shows:** which files Check Media **lists** as unused. Anki then offers
  to delete them; the user chooses. That the app's delete button deletes
  exactly that list is not tested here.
- **Doesn't show:** behaviour on AnkiDroid or AnkiMobile, which have their
  own media check code. That stays with `compat/VERIFY_IN_ANKI.md` (A8).

## Still open in issue 21

- Question 3: the complete list of each design's media references (the
  scanner).
- Question 4: how each affected design looks without its files.
- Question 5: options for the fix, compared.

## Question 3: every local media file the built-in designs use

Answered 2026-12-27 with `localMediaReferences` (`src/domain/mediaReferences.js`), which searches CSS `url()` and `@import`, and template `src` and `href`. It skips web URLs, `data:` URLs, rooted paths, `#fragments`, `{{Field}}` values and anything inside a comment.

On `main` at `09a7a53` it finds **14 distinct local files, referenced 18 times, by 11 designs**. That is exactly the 13 files of concern CON-2 plus `blue_circuits.jpg` of CON-3. No file beyond those two concerns, and every one of the 14 exists in `public/`. The test "every local file a built-in design refers to exists in public/" keeps that true as designs change.

## Question 4: how each affected design looks without its files

Measured 2026-12-27 with `e2e/research/design-without-media.research.js`
(`pnpm exec playwright test --project=research`; screenshots and
`report.md` are written to `test-results/research/design-without-media/`).
11 designs, card 1, front and back, AnkiDroid phone page and desktop page,
four conditions:
- normal;
- **online** with the local files missing, where web copies still load;
- **offline** with the local files missing;
- offline with the files present, which separates the files' own effect
  offline.

**Online, files missing** (Check Media deleted them; the device is online):

- **No visible change in 5 designs.** Their CSS lists a jsDelivr copy after
  the local file: Beach Night Poster, Blackboard and Chalk, Game Menu UI,
  Starry Night Poster, Stormy Night Poster.
- **Visibly changed in 6, but every card stays readable** (judged from the
  screenshots):
  - Da Vinci Sketch: plain white, parchment and sketch lines gone (100% of
    pixels).
  - Glowing Blue Circuits: the circuit background is gone (40–63%); it's an
    `<img src>`, which has no fallback.
  - Ink on Ricepaper: the paper texture changes (54–67%).
  - Classic Apple: the Chicago font and grey frame are gone (15–55%).
  - Blueprint Theme and Index Card: the sketch lines on the back are gone
    (8–27%).

**Offline:** the missing files matter much less than losing the network
itself. The same designs, offline with their files present, already lose
layout and fonts (concern CON-6). Missing files add to that only in the
designs above, and Blackboard and Chalk (its chalk font and background,
25–29%).

### Corrections to question 4 (2026-12-27)

- "Their CSS lists a jsDelivr copy after the local file" is a real
  fallback only for fonts (`@font-face` `src`, as in Blackboard and Chalk).
  For backgrounds, the two URLs are two layers, both drawn (concern
  CON-7). Ink on Ricepaper changed online for that reason, although its
  jsDelivr copy loaded.
- Game Menu UI's 0% doesn't mean "unaffected". Its `pointer.svg` is a
  cursor shown only on the active menu item, a state the screenshots
  don't capture.

## Question 5: options for the fix, compared (no decision)

Measured 2026-12-27 on `main`: the 14 files total 3,315 KB. Per design they
range from 5 KB (Game Menu UI) to 1,550 KB (Blackboard and Chalk, mostly
its background image). `tachyons.min.css` is 72 KB.

| Option | Survives Check Media (CON-1–3) | Works offline | Cost | Evidence |
|---|---|---|---|---|
| **A. Rename local files to `_name`** (keep the old names too, so existing jsDelivr URLs and copied templates keep working) | yes | yes, if the file is in the media folder | 14 file copies; CSS and template edits in 11 designs; users must copy the files into their media folder (or issue 14's package does it) | Anki desktop's code: `_` names never listed (PR 25). Devices: not checked (A8). |
| **B. Inline files as `data:` URLs in the CSS** | yes, no media files at all | yes | CSS grows by the base64 size (about +33%): 13 KB for Game Menu UI, 75 KB for Classic Apple, about 2 MB for Blackboard and Chalk. Anki keeps note type CSS in its database and every card render parses it (the effect on speed is a guess, not measured) | Size only; nothing run in Anki |
| **C. Web copies only** (drop the local files) | yes, nothing local | no: online only | Edits in 11 designs; one jsDelivr copy each | Q4 run: offline, web files fail |
| **D. Refer to the files from a note field** (for example a hidden field listing them) | yes | yes, if present | Every note must carry the field; it shows in Anki's editor; easy to lose | Anki's code counts field references (PR 25's control test) |
| **E. Shared `_` files installed once per collection** (as `_custom.css` in issue 45), carried by the `.apkg` (issue 14) | yes (as A) | yes | Depends on issue 45's results and issue 14's writer; also the remedy for Tachyons and fonts (CON-6), which A–D don't address | Issue 45 not run yet |

Notes:
- **A and E combine:** `_` names are how E's shared files survive.
- **B fits small files** (Game Menu UI, Classic Apple) better than large backgrounds. That's a judgement, not measured.
- **For backgrounds, none of A–E needs the two-layer pattern** (CON-7). One reference to the right copy is enough.
- **Fonts and Tachyons (CON-6):** only E, or inlining each design's used Tachyons classes and fonts, removes the dependence on the network. That size is not measured yet.

Deciding among these is Avi's; this section only lays out what each costs and what evidence there is.
