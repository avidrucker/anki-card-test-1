# To confirm in a real Anki

Things this repo states or assumes about Anki that its own tests cannot show,
because they need Anki itself: the desktop app, AnkiDroid, AnkiMobile, or
Anki's Python package.

**Keeping it current.** A PR that adds a claim about Anki that CI can't test
adds an item here. A check that settles an item updates its status and result
in the same PR as any fix it leads to. Results record the date, the Anki
version, and the device and OS.

**Where:**
- **GUI/device:** needs the Anki app, because it's about how cards look or behave.
- **Automatable:** can run in CI with Anki's Python package (`pip install anki`),
  no GUI. That covers importing and storing, not rendering. Planned in #14 (test 3).

| ID | Confirm | Where | Status |
|---|---|---|---|
| [A1](#a1-the-probe-card-in-anki-desktop) | The probe card in Anki desktop | GUI | not checked |
| [A2](#a2-the-probe-card-on-ankidroid) | The probe card on AnkiDroid | device | not checked |
| [A3](#a3-the-probe-card-on-ankimobile) | The probe card on AnkiMobile | device | not checked |
| [A4](#a4-scrollbar-width-on-ankimobile) | `scrollbar-width` on AnkiMobile | device | not checked |
| [A5](#a5-background-attachment-fixed-on-ankimobile) | `background-attachment: fixed` on AnkiMobile | device | not checked |
| [A6](#a6-code-rains-mix-blend-mode-color-on-ankimobile) | Code Rain's `mix-blend-mode: color` on AnkiMobile | device | not checked |
| [A7](#a7-which-chalk-font-each-app-shows) | Which chalk font each app shows | GUI, devices | not checked |
| [A8](#a8-a-font-in-the-collections-media-folder) | A font in the collection's media folder | GUI | not checked |
| [A9](#a9-cards-offline) | Cards offline | device | not checked |
| [A10](#a10-the-type-in-answer-box) | The type-in answer box | GUI, devices | not checked |
| [A11](#a11-replay-buttons) | Replay buttons | GUI, devices | not checked |
| [B1](#b1-the-anki-does-statements-in-the-export-spec) | The "Anki does" statements in the export spec | automatable | not checked |
| [B2](#b2-a-note-that-produces-no-cards) | A note that produces no cards | automatable | not checked |
| [B3](#b3-a-package-with-a-note-type-and-no-notes) | A package with a note type and no notes | automatable | not checked |

## Rendering and behavior

### A1. The probe card in Anki desktop

- **Confirm:** the probe's report in Anki desktop 26.11 matches the run recorded in
  `compat/README.md` ("Results so far"), which ran in Qt WebEngine 6.11.2 outside Anki.
- **Why it matters:** `pnpm check:anki` and the README's support table assume
  Anki desktop renders exactly as that engine does. If the reports differ,
  `anki-targets.js` names the wrong engine.
- **How:** the steps in `compat/README.md` ("The probe card"), on each desktop OS available.
- **Result:** —

### A2. The probe card on AnkiDroid

- **Confirm:** the probe's report on AnkiDroid. Record the device's Android
  System WebView version (Android Settings → Apps → Android System WebView).
- **Why it matters:** `anki-targets.js` assumes WebView 116 or later
  (AnkiDroid's warning threshold). Real devices may be older or newer.
- **How:** sync the probe note from A1 and open it in AnkiDroid.
- **Source:** `compat/README.md` ("Not yet run on AnkiDroid or AnkiMobile devices").
- **Result:** —

### A3. The probe card on AnkiMobile

- **Confirm:** the probe's report on AnkiMobile. Record the iOS version.
- **Why it matters:** caniuse data is the only basis today for every
  AnkiMobile result, including A4–A6.
- **How:** sync the probe note from A1 and open it in AnkiMobile.
- **Source:** `compat/README.md`.
- **Result:** —

### A4. `scrollbar-width` on AnkiMobile

- **Confirm:** in 9 themes, `scrollbar-width` is meant to hide or thin the
  scrollbar. Does a long card on iOS below 26.2 look acceptable without it?
- **Why it matters:** if the scrollbar spoils the design, those themes need
  another way to hide it. If not, the REVIEW entry becomes a written reason.
- **How:** a long card in one of those themes, on iOS before 26.2 and on 26.2 or later.
- **Source:** `compat/accepted.json` (entry `*` / `css-scrollbar`, marked REVIEW).
- **Result:** —

### A5. `background-attachment: fixed` on AnkiMobile

- **Confirm:** in Beach Night Poster and Starry Night Poster, the background
  scrolls with the card on iOS. Do those designs still look right?
- **Why it matters:** decides whether the REVIEW entries are fixed or accepted.
- **How:** a long card in each theme on AnkiMobile; scroll.
- **Source:** `compat/accepted.json` (two `background-attachment` entries, marked REVIEW).
- **Result:** —

### A6. Code Rain's `mix-blend-mode: color` on AnkiMobile

- **Confirm:** without blending, does Code Rain's `.matrix::after` overlay
  still look like the design, or does it cover the card?
- **Why it matters:** decides whether the REVIEW entry is fixed or accepted.
- **How:** a Code Rain card on AnkiMobile, compared with Anki desktop.
- **Source:** `compat/accepted.json` (entry Code Rain / `css-mixblendmode`, marked REVIEW).
- **Result:** —

### A7. Which chalk font each app shows

- **Confirm:** Blackboard and Chalk is drawn in the real Chalkduster in Anki on
  macOS and in AnkiMobile, and in Schoolbell Chalk in Anki on Windows and Linux
  and in AnkiDroid.
- **Why it matters:** #11 lists Chalkduster first so Apple users keep it,
  and checks this only in Chrome on a CI Mac (the macOS goldens), not in
  Anki. If AnkiMobile has no Chalkduster, iPhone users get Schoolbell Chalk.
  That's acceptable, but the README should say so.
- **How:** a Blackboard and Chalk card in each app, compared with the goldens
  in #11: `e2e/goldens/__goldens__/blackboard.apple-goldens.spec.js/`
  (Chalkduster) and `e2e/goldens/__goldens__/designs.goldens.spec.js/blackboard-and-chalk/`
  (Schoolbell Chalk).
- **Source:** #11.
- **Result:** —

### A8. A font in the collection's media folder

- **Confirm:**
  1. A card loads `SchoolbellChalk.woff2` from the collection's media folder
     (`url(SchoolbellChalk.woff2)`) with the computer offline.
  2. **Tools → Check Media** lists a font used only from CSS as unused
     unless its name starts with `_`, and keeps it when it does. Anki's
     source says so (concern CON-1 in
     [claims-data/CONCERNS.md](../claims-data/CONCERNS.md)); confirm it in Anki.
  3. With no file in the media folder and the computer online, the jsDelivr
     URL is used instead.
- **Why it matters:** #11's `@font-face` relies on all three. Point 2 is
  also what the "local first, CDN second" plan in `TODOS.md` depends on.
- **How:** Anki desktop; copy the file into the profile's `collection.media` folder.
- **Source:** #11; `TODOS.md` ("host fonts and images locally in Anki",
  "local first, remote second strategy").
- **Result:** —

### A9. Cards offline

- **Confirm:** with the device offline, which designs still show their fonts,
  Tachyons and images, and which fail. Does each failing design's card still
  read correctly (text visible, sensible fallback font)?
- **Why it matters:** Anki is used offline, and designs import fonts and
  Tachyons from CDNs. A design whose fallback is unreadable needs a better
  fallback or a local copy (A8).
- **How:** sync cards in several themes, set the phone to airplane mode,
  and restart the app so nothing is cached in memory.
- **Source:** `TODOS.md` ("offline first strategy").
- **Result:** —

### A10. The type-in answer box

- **Confirm:**
  1. In all 28 designs that use `{{type:term}}`, Anki's own type-in box takes
     the design's styling, on both sides.
  2. The `<img class="dn" src onerror="…">` trick in 26 designs sets the
     box's placeholder from `#input-container`'s `placeholder` attribute.
  3. How Anki's answer comparison (typed versus correct) looks in each design.
- **Why it matters:** the designer doesn't show Anki's box. It shows a
  stand-in, `<input type="text" id="typeans" class="input-field">`, from
  `typeAnswerInput` in `src/domain/sampleNote.js`, and the stand-in doesn't
  run the `onerror` script. Its preview is only right if Anki's real markup
  takes the same styling. The answer comparison isn't previewed at all.
- **How:** a note in several designs, in each app. Type a partly wrong
  answer, then show the back.
- **Source:** `src/domain/sampleNote.js`; the designs' templates in `public/*.json`.
- **Result:** —

### A11. Replay buttons

- **Confirm:** the `.replay-button` styling in 13 designs applies to Anki's
  own audio buttons in each app.
- **Why it matters:** `.replay-button` is the class Anki gives its
  `[sound:…]` buttons. The designer never renders that element; its sample
  audio uses `<button class="play-button">` instead (`src/domain/sampleNote.js`).
  So that styling has never been seen working.
- **How:** a note with a `[sound:…]` field in those designs, in each app.
- **Source:** `src/domain/sampleNote.js`; `public/*.json`.
- **Result:** —

## Import and storage

These are automatable with `pip install anki`; #14 plans the CI job.

### B1. The "Anki does" statements in the export spec

- **Confirm:** each "Anki does" statement in `docs/spec/anki-export.md`.
  For example: a duplicate field name becomes `Front+`, an empty deck-name
  part becomes `blank`, a tag with a space becomes two tags, and a front
  template with no field is refused.
- **Why it matters:** the export rules reject exactly what those statements
  say Anki would rewrite. They come from reading Anki's source (pinned
  commit `fd8bcb4`), and the tests check our rules only against a port of
  that code.
- **How:** for each statement, apply the input through Anki's Python
  package (add a note type, deck, note or tag), then read back what was stored.
- **Source:** #13.
- **Result:** —

### B2. A note that produces no cards

- **Confirm:** what Anki does when it imports a note whose fields give every
  template a blank front: does it import the note with no cards, skip it, or
  refuse the package?
- **Why it matters:** decides open question 3 in `docs/spec/anki-export.md`
  (whether the export should reject such notes).
- **Source:** #13.
- **Result:** —

### B3. A package with a note type and no notes

- **Confirm:** whether Anki imports a note type from a package that has no notes.
- **Why it matters:** decides open question 4 in `docs/spec/anki-export.md`.
  Rule N1 requires at least one note until this is known. If Anki imports
  the note type, sharing a design alone becomes possible.
- **Source:** #13.
- **Result:** —
