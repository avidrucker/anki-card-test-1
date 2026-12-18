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
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Open your browser and navigate to `http://localhost:5173/`

## Tests

- `npm test` — unit tests (Vitest): template engine, designer state, session storage.
- `npm run lint` — ESLint.
- `npx playwright test` — end-to-end tests in Chromium against the dev server
  (run `npx playwright install chromium` once first).

- `npm run check:anki` — checks theme CSS against the engines Anki uses on each
  platform. See [compat/README.md](compat/README.md), which also explains the
  probe card for testing inside Anki itself.

CI (`.github/workflows/ci.yml`) runs all of these on every push and pull request.
Visual snapshot baselines depend on the exact browser build. If they fail in CI
after a Playwright upgrade, run the CI workflow manually with **update_snapshots**
checked, download the `playwright-baselines` artifact, and commit the images.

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