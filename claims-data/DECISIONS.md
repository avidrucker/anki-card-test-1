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
