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
