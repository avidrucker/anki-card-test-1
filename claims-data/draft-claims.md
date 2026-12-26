# Draft claims

Drafted by Claude for Avi to admit or reject. Placeholder IDs (`d1`, `d2`, …);
a real ID is minted only on admission.

## d1 — Anki 26.11's Check Media (`col.media.check()` in the `anki` Python package) lists a media file as unused when only note type CSS `url()` or a card template `<img src>` refers to it and its name doesn't start with `_`, and never lists a `_`-prefixed file, even one nothing refers to
**Bears-on.** Concerns CON-1, CON-2 and CON-3; the rename to `_SchoolbellChalk.woff2` in PR 11; issue 21 (questions 1–2).
**How to verify.** Run `compat/anki/test_check_media.py` (PR 25) with `anki==26.11`. Green-on: the test as committed in PR 25 (8 pass, and the `anki` CI job passed). Red-on: a copy in which the CSS-only and template-only files are also used in a note field fails 3 tests (run by hand 2026-12-25; to be kept as a scratch script). Pin both commits once PR 25 merges.
