import { test, expect } from '@playwright/test';
import { designName, editor, previewFrame, waitForPreview } from './helpers.js';

// The editor (CodeMirror) is loaded on demand: src/components/CodeEditor.jsx
// through React.lazy in EditorPane. This holds its file back and checks that
// the rest of the app doesn't wait for it.
// (scripts/check-bundle-size.mjs checks the production build's main file.)

const EDITOR_MODULE = /\/CodeEditor[^/]*\.jsx?(\?|$)/;

test('the preview renders while the editor is still downloading, and the editor appears after', async ({ page }) => {
  let releaseEditor;
  const editorHeld = new Promise((resolve) => { releaseEditor = resolve; });
  let editorRequested = false;
  await page.route(EDITOR_MODULE, async (route) => {
    editorRequested = true;
    await editorHeld;
    await route.continue();
  });

  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  // While the editor's file is held back: the card has rendered...
  await waitForPreview(page);
  const cardText = await previewFrame(page).locator('body').innerText();
  expect(cardText.trim().length).toBeGreaterThan(0);
  // ...the editor's file was asked for, and isn't there yet; its panel is
  // a placeholder in the editor's place.
  expect(editorRequested).toBe(true);
  await expect(page.locator('.cm-content')).toHaveCount(0);
  const placeholder = page.getByRole('status', { name: 'Loading editor' });
  await expect(placeholder).toBeVisible();
  const panel = page.locator('.editor section');
  const panelBefore = await panel.boundingBox();

  // Control: once the file arrives, the editor replaces the placeholder,
  // showing the design's code, and the panel keeps its size and place.
  releaseEditor();
  await expect(editor(page)).toBeVisible();
  await expect(editor(page)).not.toHaveText('');
  await expect(placeholder).toHaveCount(0);
  expect(await panel.boundingBox()).toEqual(panelBefore);
});

test('if the editor fails to load, the rest of the app keeps working and Retry loads it', async ({ page }) => {
  let failEditor = true;
  await page.route(EDITOR_MODULE, (route) => (failEditor ? route.abort() : route.continue()));

  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  // The editor's file failed: the header and the card preview still render...
  await expect(designName(page)).not.toHaveText('');
  await waitForPreview(page);
  const cardText = await previewFrame(page).locator('body').innerText();
  expect(cardText.trim().length).toBeGreaterThan(0);
  // ...and the editor's panel says so, with a way to try again.
  const failure = page.locator('.editor').getByRole('alert');
  await expect(failure).toContainText("The editor couldn't load");
  await expect(page.locator('.cm-content')).toHaveCount(0);

  // Control: once the file can load, Retry brings the editor up with the design's code.
  failEditor = false;
  await failure.getByRole('button', { name: 'Retry' }).click();
  await expect(editor(page)).toBeVisible();
  await expect(editor(page)).not.toHaveText('');
  await expect(failure).toHaveCount(0);
});
