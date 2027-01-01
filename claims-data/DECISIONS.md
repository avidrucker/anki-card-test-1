# Decisions

Decisions of record for this project. Entries are only added, never edited
or removed (see `README.md`).

## DEC-1. This project's ledger is committed, and holds no work tracking

- **Decided:** 2026-12-25, by Avi (voice).
- **Decision:** as an exception to the `verify-claims` skill, which keeps
  `claims-data/` out of git, this project's ledger is committed in the repo,
  in `claims-data/`. It holds decisions, concerns, claims and draft claims.
  Tasks to build or fix things are GitHub issues; bugs are GitHub issues
  too where GitHub can track them. No to-dos in the ledger.
- **Why:** keep one place for what we know and decide, and not duplicate
  the work tracking GitHub already does.

## DEC-2. Ledger IDs use kind prefixes; concerns C1–C3 renamed once

- **Decided:** 2026-12-25, by Avi (voice).
- **Decision:** ledger entries carry IDs with a kind prefix: `CON-<n>` for
  concerns and `DEC-<n>` for decisions (the scheme is in `README.md`), and
  code and tests refer to entries by these IDs. As a one-time exception to
  the rule that entries aren't edited, the three concerns first filed as
  C1, C2 and C3 were renamed `CON-1`, `CON-2` and `CON-3`, everywhere they
  were mentioned. Their content is unchanged.
- **Why:** the IDs then match the scheme used in Avi's other ledgers.

## DEC-3. The MVP writes Anki's modern package format; legacy comes after the MVP

- **Decided:** 2026-12-25, by Avi (voice).
- **Decision:** the `.apkg` writer for the MVP (issue 14) writes Anki's
  modern package format (the newer collection layout, compressed). The
  legacy format, which older clients such as old AnkiDroid versions also
  import, is a separate piece of work after the MVP (issue 29).
- **Why:** Avi's choice. Claude had recommended legacy first, because every
  client imports it and it needs only SQLite and a zip library; the modern
  format also needs compression in the browser.

## DEC-4. Note IDs (guids) come from the note's content, for the MVP

- **Decided:** 2026-12-25, by Avi (voice), taking Claude's recommendation.
- **Decision:** for the MVP, the `.apkg` writer (issue 14) derives each
  note's guid from its content (for example, a hash of the note type's name
  and the note's first field), so the same note gets the same guid on every
  export. The exact recipe is set in issue 14's spec.
- **Alternative kept open:** random guids stored with each note, which
  survive any edit but need the designer to save them. Avi asked that this
  stay on record as a possible future alternative, alongside or instead of
  the content-based guid. Not yet a ticket.
- **Why:** content-based needs no storage, which the designer doesn't have
  for notes yet. This is Claude's judgement, not a measurement. The trade-off:
  editing a note's first field makes it a new note on re-import.
- **Not yet verified:** that Anki recognises an already-imported note by its
  guid when a package is imported again. That comes from Anki's documented
  behaviour as Claude understands it, not from a test; issue 14's
  import-into-Anki CI test should check it.

## DEC-5. The MVP exports today's six fixed fields; mapping fields onto design roles comes after

- **Decided:** 2026-12-26, by Avi (voice).
- **Decision:** for the MVP, a design is exported with the six field names
  every built-in design uses today (`term`, `reading`, `translation`,
  `transliteration`, `audio`, `picture`), in issue 30. Letting a design
  declare roles (main term, reading, zero or more audio, zero or more
  images, …) and mapping any note type's fields onto them comes after the
  MVP, in issue 31.
- **Why:** Avi wants designs applied to any note type eventually, which is
  a larger design and engineering problem; the fixed six fields get a
  working export first.

## DEC-6. `term` is the first field of the exported note type

- **Decided:** 2026-12-26, by Avi (voice), for his Japanese vocabulary notes.
- **Decision:** in the MVP export (issue 30), `term` is the note type's first
  field. It is therefore Anki's sort field, and by DEC-4 the field each
  note's guid is built from.
- **The other five fields:** not decided by Avi. Unless he says otherwise,
  issue 30 keeps the sample data's order for them: `audio`, `reading`,
  `translation`, `transliteration`, `picture` (Claude's default).
- **Evidence behind the choice:** in `public/dummy_card_data.json`, the six
  real notes each have a different `term`, while `audio` is a list of file
  names (two files in one note).

## DEC-7. A sample note's `Tags` become its Anki tags, not a field

- **Decided:** 2026-12-26, by Avi (voice), taking Claude's recommendation.
- **Decision:** in the MVP export (issue 30), each sample note's `Tags` list
  becomes that note's Anki tags. The note type gets no `Tags` field, so it
  has the six fields of DEC-5. A template's `{{Tags}}` then shows the tags
  as Anki does.
- **Evidence:** the 25 tags on the six real sample notes in
  `public/dummy_card_data.json` all pass export rule N5 (checked
  2026-12-26 with `tagProblem`). What Anki does with a field named `Tags`
  was not checked, and this decision avoids needing to.

## DEC-8. We write the `.apkg` writer ourselves, not with a library

- **Decided:** 2027-01-01, by Avi (voice), taking Claude's recommendation.
- **Decision:** issue 14's package writer is our own code, not a library
  such as genanki-js or ankipack.
- **Why:** most of the package's details are already decided here (DEC-3 to
  DEC-7: modern format, content-based guids, six fixed fields, `term`
  first, tags), and our own code can follow them exactly. This is Claude's
  judgement; no library was evaluated against these decisions.
