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

## C1. Anki may delete a font that only CSS uses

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

## C2. Anki may delete 13 media files that designs use only from CSS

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
- **Concern:** the same mechanism as C1, for these files. Check Media lists
  a media file as unused unless a note field refers to it or its name
  starts with `_`. Note type CSS is not read. A user who deletes unused
  media loses these files. The designs then work only online, through
  their jsDelivr fallbacks (where they have one), or lose those fonts and
  images.
- **Evidence so far:**
  - The list above: a scan of each design's `cardCss`, `frontHtml` and
    `backHtml` for `url(...)` values that aren't `http(s):`, `data:`, `#` or
    `/` URLs.
  - The mechanism: Anki's source, as cited in C1 (`rslib/src/media/check.rs`
    at `fd8bcb4`).
  - Not checked: whether every design has a working jsDelivr fallback for
    every file, and how each design looks without them. Not seen in a real
    Anki.
- **Settles it:** the research ticket for testing and evidencing this
  (filed with this item), and its checks in a real Anki.
- **Blocks:** nothing yet.
- **Outcome:** —
