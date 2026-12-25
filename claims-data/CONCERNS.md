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
- **Concern:** Anki's **Tools → Check Media** reports files that no note
  field refers to as unused, and offers to delete them. A font that only a
  note type's CSS uses is in no field. Anki's convention is that a media file
  whose name starts with `_` is kept even when unused. If that is how it
  works, a user who runs Check Media loses `SchoolbellChalk.woff2`. The card
  then falls back to jsDelivr, so it works only online.
- **Evidence so far:** none from this repo. The `_` convention is from
  general Anki knowledge; it has not been checked against Anki's source or
  a real Anki.
- **Settles it:** item A8, point 2, in `compat/VERIFY_IN_ANKI.md`. A faster
  route that settles the source half: read how Check Media decides a file is
  unused in Anki's source (`rslib/src/media/check.rs`, pinned commit
  `fd8bcb4`). Then run A8 to confirm it in Anki.
- **Blocks:** proposed to block merging #11 until settled. Alternative:
  rename the file to `_SchoolbellChalk.woff2` in #11 now. That is safe
  whichever way the check goes, but it changes the jsDelivr URL and the
  `@font-face` in the design.
- **Outcome:** —
