# Anki Card Designer

This app makes creating Anki cards using HTML and CSS easier, faster, and more fun. Access the app here: https://avidrucker.github.io/anki-card-test-1/

## Features

- **Easy Card Creation**: Quickly create Anki cards by writing HTML.
- **Customizable Styling**: Customize the styling of your cards using CSS.
- **SVG/CSS Image Filters**: Apply SVG/CSS image filters to your card images.
- **Google Fonts Integration**: Import Google fonts directly from the CSS editor pane.
- **Live Preview**: See a live preview of your card design as you make changes.
- **Built-in Card Templates**: Choose from several built-in card templates to get started.
- **Dummy Card Data**: Add dummy card data to see how your card will look with real content.
- **Syntax Highlighting, Code Formatting, and Line Numbers**: Enjoy modern code editing features.
- **Save and Load Designs**: Save your card designs as a JSON file to your computer, and upload your own designs back into Anki Card Designer.
- **Autosave to Local Storage**: Your card designs are automatically saved to your browser's local storage.
- (NOT YET) ~~Export to Anki: Export your cards as Anki decks for easy import into the Anki app.~~

## Getting Started (for developers)

To get started working with the Anki Card Designer on your local machine, follow these steps:

1. Clone the repository: `git clone https://github.com/your-username/anki-card-designer.git`
2. Install dependencies: `pnpm install`
3. Start the development server: `pnpm dev`
4. Open your browser and navigate to `http://localhost:5173/`

## Tests

- `pnpm test` — unit tests (Vitest): template engine, designer state, session storage.
- `pnpm lint` — ESLint.
- `pnpm test:e2e` — end-to-end tests in Chromium against the dev server
  (run `pnpm exec playwright install chromium` and `pnpm test:fonts` once first).

- `pnpm check:anki` — checks theme CSS against the engines Anki uses on each
  platform. See [compat/README.md](compat/README.md), which also explains the
  probe card for testing inside Anki itself.

CI (`.github/workflows/ci.yml`) runs all of these on every push and pull request.
## Design goldens

Screenshot goldens catch any unintended change to how a design looks.

- `e2e/goldens/designs.goldens.spec.js`: every built-in design, front and back,
  on a phone (AnkiDroid's page, 412×915) and on desktop (Anki desktop's
  reviewer page, 1280×800). Cards render in `e2e/harness/`, which reproduces
  each app's page structure and base CSS (sources in
  `e2e/harness/environments.js`).
- `e2e/goldens/preview.goldens.spec.js`: the designer's own preview for a few
  designs.
- `e2e/goldens/blackboard.apple-goldens.spec.js`: Blackboard and Chalk as
  Apple users see it, in Chalkduster. Apple's licence does not allow this
  project to serve Chalkduster, so the theme lists it first (used where it is
  installed: macOS, iOS) and falls back to Schoolbell Chalk (an emboldened
  Schoolbell, Apache 2.0, `public/SchoolbellChalk.woff2`). These goldens are
  made and compared on CI's macOS runner (job `goldens-apple`), the only place
  Chalkduster is installed; the update run pushes them to `goldens/run-<id>-macos`.

Rendering is made repeatable: Google Fonts, this repo's jsDelivr files and
Tachyons are served from local copies (`e2e/support/offline.js`; fetch the
fonts once with `pnpm test:fonts`), remote images and pages get fixed
stand-ins, and all motion (CSS, Web Animations, SVG `<animate>`) is frozen
before the screenshot.

Goldens differ between browser builds and between OS fallback fonts, so they
are made and compared only in Playwright's Docker image:

- `pnpm goldens` compares, `pnpm goldens:update` regenerates (needs Docker).
- In CI they run in the same image. To create or refresh them there, run the
  CI workflow manually (Actions → CI → Run workflow) with **update_snapshots**
  checked. The run pushes the new images to a branch named
  `goldens/run-<run id>`; open a pull request from it, look at the images in
  GitHub's diff view, and merge. (They are also uploaded as the
  `playwright-goldens` artifact.)

Until goldens exist, those tests are skipped with a message; after that, a
missing golden fails. `pnpm test:e2e` runs everything except the goldens.

## Responsive check

`pnpm test:responsive` (about 15 minutes; also runs in CI) renders every
design, every sample card and both sides in the page structure of Anki desktop
(1280, 1920 and 800 px wide) and of AnkiDroid (360 and 412 px phones, an 800 px
tablet), and audits each page:

- **Errors fail the run:** sideways scrolling, text cut off or covered, images
  squashed or broken, assets that fail to load. To accept one deliberately, add
  it to `e2e/responsive/known-issues.json` with a note.
- **Warnings are printed and attached to the report:** text contrast below WCAG
  AA (measured on the screenshot, so it sees photos and gradients), text
  overlapping text, words broken mid-word, cut-off placeholders, small text or
  tap targets on phones, nested scroll areas.

Each check has a red/green test in `e2e/layout-audit.spec.js`: a fixture with
the problem must give exactly that finding, and the same fixture without it
must give none.

## Design files

Built-in designs (`public/*.json`) and exported designs use one JSON format,
read and written only by `src/domain/designFormat.js`:

```json
{ "formatVersion": 1, "designName": "…", "frontHtml": "…", "backHtml": "…", "cardCss": "…" }
```

Files without `formatVersion` (exported before December 2026) are version 0
and still import. A file from a newer version of the designer is refused with
a message rather than loaded wrongly. To add a built-in design, add its file to
`public/`; the design list is generated from that folder.

## Deployment

Every push to `main` whose checks and browser tests pass is published to
GitHub Pages by CI (the `deploy` job pushes `build/` to the `gh-pages`
branch). `pnpm run deploy` still does the same by hand.

## Usage

1. Open the Anki Card Designer in your browser.
2. Write your HTML and CSS code to design your Anki card.
3. Use the live preview to see how your card will look.
4. Customize the styling as desired.
5. Save your designs to a JSON file on your computer.
6. (NOT YET) ~~Export your cards as Anki decks for easy import into the Anki app.~~

## Contributing

Contributions are welcome! If you have any ideas, suggestions, or bug reports, please open an issue or submit a pull request.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for more information.