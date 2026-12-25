# Anki export: specification

Status: draft, format 1. Code: `src/domain/ankiExport.js`. Machine-readable
structure: `docs/spec/anki-export.schema.json` (generated; see below).

## Words used here

- **Rule** (an ID such as `F2`): something `checkAnkiExport` enforces today.
  Every rejection names the rule it broke. The tests in
  `src/__tests__/ankiExport.test.js` show each rule rejecting a value that
  breaks it and accepting the same value fixed.
- **Anki does**: what Anki's own code does, read from
  [ankitects/anki at `fd8bcb4`](https://github.com/ankitects/anki/tree/fd8bcb46cefe2f8178b28b181c06e73e36d994ec)
  (2026-12-23). Each such statement links the file it comes from.
- **Open question**: not decided; nothing enforces it.

## What an export is

An export is one deck, one note type and the notes to add to that deck. It is
the input to the code that will write an Anki package (`.apkg`); it does not
describe the package itself. Separating the two means the rules can be tested
without SQLite or a zip file, and the package writer can change (legacy or
modern `.apkg`, see open questions) without changing this model.

```json
{
  "formatVersion": 1,
  "deck": { "name": "Spanish::Verbs" },
  "noteType": {
    "name": "Blackboard and Chalk",
    "kind": "standard",
    "fields": [{ "name": "Front" }, { "name": "Back" }],
    "templates": [
      { "name": "Card 1", "front": "{{Front}}", "back": "{{FrontSide}}<hr id=answer>{{Back}}" }
    ],
    "css": ".card { font-family: Arial; }"
  },
  "notes": [
    { "guid": "k3#Qp1x", "fields": { "Front": "hola", "Back": "hello" }, "tags": ["spanish::basics"] }
  ]
}
```

A note's `fields` is keyed by field name. The note type's `fields` array sets
the order, which the package writer uses because Anki stores a note's fields
as an ordered list.

## Policy: reject what Anki would rewrite

Anki does not refuse most bad names: it rewrites them. It deletes
characters, renames a duplicate field from `Front` to `Front+`, and renames an
empty deck-name part to `blank`. A field that Anki renames no longer matches
the `{{Front}}` in the templates, and the cards break.

**Rule of this spec:** a value is accepted only if Anki would store it
unchanged. The tests check this against a port of Anki's rewriting code for
every name rule (see "How the rules are tested").

## Rules

### Structure

| ID | Rule |
|---|---|
| V1 | `formatVersion` is `1`. |
| S1 | The value has exactly the keys shown above, with those types. No other keys are accepted. |

The cross-value rules below (F4, N2, N4, T3–T7) are checked only once the
structure is valid, so a structurally broken value reports structure problems first.

### Deck

| ID | Rule | Anki does |
|---|---|---|
| D1 | The deck name, split on `::`, has no empty part; no part starts or ends with whitespace or `:`; it has no ASCII control characters; it is in Unicode NFC. | Deletes control characters, trims whitespace and `:` from each part, renames an empty part to `blank`, converts to NFC ([decks/name.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/decks/name.rs)). |

### Note type

| ID | Rule | Anki does |
|---|---|---|
| NT1 | The name is not empty, has no `"`, and is in NFC. | Deletes `"`; refuses an empty name; converts names to NFC ([notetype/mod.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/notetype/mod.rs) `prepare_for_update`). |
| NT2 | `kind` is `"standard"`. Cloze note types are not in format 1. | — |

### Fields

| ID | Rule | Anki does |
|---|---|---|
| F1 | There is at least one field. | Refuses a note type with none ("1 field required"). |
| F2 | A field name is not empty; has none of `:` `{` `}` `"`; does not start or end with whitespace; does not start with `#`, `/` or `^`. | Deletes `: { } "`, trims whitespace, strips leading `# / ^` ([notetype/fields.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/notetype/fields.rs) `fix_name`). |
| F3 | A field name is in NFC. | Converts it to NFC (`normalize_names`). |
| F4 | No two field names are equal ignoring case. | Appends `+` to the later one, comparing with Unicode case folding (`ensure_names_unique`, `UniCase`). |

Whitespace here means Rust's `char::is_whitespace` (Unicode White_Space), not
JavaScript's `\s`: U+0085 is whitespace and U+FEFF is not.

Case folding: the code compares `name.toUpperCase().toLowerCase()`, an
approximation of the Unicode case folding that Anki's `UniCase` uses. It can
differ for a few non-Latin characters. **Open question:** use a full case-fold
table if a real design ever hits the difference.

### Card templates

| ID | Rule | Anki does |
|---|---|---|
| T1 | There is at least one template. | Refuses a note type with none. |
| T2 | A template name is not empty, has no `"`, and is in NFC. | Deletes `"` ([notetype/templates.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/notetype/templates.rs) `fix_name`). |
| T3 | No two template names are equal ignoring case. | Appends `+`. |
| T4 | Both sides parse (balanced `{{#X}}…{{/X}}`). Checked with the designer's own parser, `src/domain/template.js`. | Refuses the note type. |
| T5 | The front uses at least one name: `{{X}}`, `{{filter:X}}`, `{{#X}}` or `{{^X}}`. | Refuses it (`NoFrontField`). Special names and `{{#c1}}`-style cloze conditionals count as Anki counts them ([template.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/template.rs) `all_referenced_field_names`). |
| T6 | Every name either side uses is a field of the note type (exact, case-sensitive match), a special name (`FrontSide`, `Card`, `CardFlag`, `Deck`, `Subdeck`, `Tags`, `Type`, `CardID`) or empty. | Refuses it (`NoSuchField`), with the same exact match (`first_unknown_field_name`). |
| T7 | No two templates have the same front, unless that front contains `{{Card}}`. | Refuses it (`ensure_template_fronts_unique`). |

### Notes

| ID | Rule | Anki does |
|---|---|---|
| N1 | There is at least one note. | — (see open questions) |
| N2 | A note has a value for every field of the note type and for no other name. | Refuses a note whose field count differs from the note type's ([notes/mod.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/notes/mod.rs) `prepare_for_update`). |
| N3 | A field value has no ASCII control character except newline and tab. | Deletes them (`normalize_field`). U+001F separates fields in Anki's database. |
| N4 | `guid` is not empty and no two notes share one. | When importing, Anki uses the guid to recognize a note it already has. |
| N5 | A tag is not empty; has no space, U+3000 or ASCII control character; split on `::` has no empty part and no part that starts or ends with whitespace; is in NFC. | Splits tags on space and U+3000; deletes control characters; trims parts; renames an empty part to `blank` ([tags/register.rs](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/tags/register.rs) `normalize_tag_name`). |

Field values are otherwise HTML and are not checked: Anki converts them to
NFC, which changes no text a person sees.

## How the rules are tested

`src/__tests__/ankiExport.test.js`:

- **Per rule:** one valid export (the control arm: accepted), and for each
  rule a copy with one change that breaks only that rule (the prove arm:
  rejected, naming that rule).
- **Name rules against Anki (property tests, fast-check):** the test file has
  a port of Anki's rewriting functions for deck names, tags, and note type,
  field and template names. For thousands of generated strings, built from
  the characters these rules care about, the test checks that this module
  accepts a string exactly when the port leaves it unchanged. The rules and
  the port are written differently (one lists what is forbidden, the other
  rewrites), so a mistake in one shows up as a disagreement. The test also
  checks that each run generates both accepted and rejected strings, so it
  can't pass by generating only one kind.
- **JSON Schema in sync:** the committed `anki-export.schema.json` equals what
  `scripts/generate-anki-export-schema.mjs` writes now.

The port follows Anki's code; it has not been run against Anki itself.
Checking the "Anki does" column against a real Anki is item B1 in
[compat/VERIFY_IN_ANKI.md](../../compat/VERIFY_IN_ANKI.md).

## JSON Schema

`pnpm run spec:schema` writes `docs/spec/anki-export.schema.json` from the Zod
schema (`z.toJSONSchema`). It describes the structure (rules V1, S1, F1, T1,
N1, NT2) for tools outside this repo. The other rules compare values or need
the template parser, so they are only in code; the schema's description says
so.

## Not in format 1

- Cloze note types (`kind: "cloze"`; Anki requires a `{{cloze:X}}` on both sides).
- Media files (images and audio named in fields, and the package's media map).
- More than one deck or note type per export; subdeck per template.
- Scheduling, review history, deck options.
- Writing the `.apkg` file. That is the next piece, as an adapter.

## Open questions

1. **Package format.** Legacy (schema 11, `collection.anki2`), which every
   Anki client imports, or modern (schema 18, `collection.anki21b`, zstd)?
   Proposal: legacy first.
2. **Guid generation.** A guid derived from the note's content (for example
   a hash of the note type name and the first field) makes re-importing an
   edited export update notes instead of duplicating them, but changes when
   the first field changes. A random guid stored with the note survives edits
   but needs somewhere to store it. Not decided.
3. **Notes with no cards.** A note whose fields make every template's front
   blank produces no cards. Should the export reject it or leave it? Not
   checked yet. (Item B2 in
   [compat/VERIFY_IN_ANKI.md](../../compat/VERIFY_IN_ANKI.md).)
4. **Exporting a note type with no notes** (sharing only a design): does Anki
   import the note type from such a package? Until a real import shows it
   does, N1 requires a note. (Item B3 in
   [compat/VERIFY_IN_ANKI.md](../../compat/VERIFY_IN_ANKI.md).)
5. **How a design becomes a note type**: its name, and how its field list is
   chosen (from the sample note, or from the names the templates use).
6. **Tested against a real Anki.** A CI job that imports the written `.apkg`
   with Anki's Python package (`pip install anki`) and reads back the notes
   would turn the "Anki does" column into tested facts.
