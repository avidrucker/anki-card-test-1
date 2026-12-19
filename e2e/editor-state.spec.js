import { test, expect } from '@playwright/test';
import {
  gotoFresh, switchDesign, editor, cursorToEnd, cursorToEndOfFirstLine, previewFrame, waitForPreview,
} from './helpers.js';

test.describe('Editor and design state', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFresh(page);
  });

  test('typing inserts at the cursor, not at the top (issue 36 guard)', async ({ page }) => {
    await switchDesign(page, 'Index Card');
    await page.getByRole('tab', { name: 'CSS' }).click();
    const secondLine = editor(page).locator('.cm-line').nth(1);
    await secondLine.click();
    await page.keyboard.press('End');
    const lineBefore = await secondLine.textContent();
    await page.keyboard.type('/*abc*/');
    await expect(secondLine).toHaveText(lineBefore + '/*abc*/');
    await expect(editor(page).locator('.cm-line').first()).not.toContainText('/*abc*/');
  });

  test('fast typing lands in order (no stale text pushed back into the editor)', async ({ page }) => {
    // Before the editor/state fix this failed about 1 run in 20.
    await switchDesign(page, 'Index Card');
    await page.getByRole('tab', { name: 'CSS' }).click();
    const line = editor(page).locator('.cm-line').first();
    await line.click();
    await page.keyboard.press('End');
    await page.keyboard.type('abcdefghijklmnopqrstuvwxyz0123456789ABCD');
    await expect(line).toHaveText('/*abcdefghijklmnopqrstuvwxyz0123456789ABCD');
  });

  test('switching design shows the new design in the editor', async ({ page }) => {
    await page.getByRole('tab', { name: 'CSS' }).click();
    await switchDesign(page, 'You Died');
    await expect(editor(page)).toContainText('YOU DIED');
    await switchDesign(page, 'Index Card');
    await expect(editor(page)).not.toContainText('YOU DIED');
  });

  test('editing the Back HTML updates the preview', async ({ page }) => {
    await switchDesign(page, 'Index Card');
    await cursorToEndOfFirstLine(page);
    // A void element: CodeMirror auto-closes ordinary tags as you type.
    await page.keyboard.type('<hr id="typed-probe">');
    await waitForPreview(page);
    await expect(previewFrame(page).locator('#typed-probe')).toHaveCount(1);
  });

  test('edits to a built-in design survive a reload (bug 5)', async ({ page }) => {
    await switchDesign(page, 'Index Card');
    await page.getByRole('tab', { name: 'CSS' }).click();
    await cursorToEndOfFirstLine(page);
    await page.keyboard.type('/*kept-after-reload*/');
    await expect(editor(page)).toContainText('/*kept-after-reload*/'); // control: the edit happened...
    // ...and was saved. (Leaving within milliseconds of the last keystroke can
    // beat the save; that is a different question from restoring a save.)
    await expect.poll(() => page.evaluate(() => localStorage.getItem('ankiCardDesigner.cardCss'))).toContain('/*kept-after-reload*/');

    // Reload without the init script that clears localStorage.
    await page.goto('about:blank');
    const context = page.context();
    const fresh = await context.newPage();
    await fresh.goto('/');
    await fresh.getByRole('tab', { name: 'CSS' }).click();
    await expect(editor(fresh)).toContainText('/*kept-after-reload*/');
  });

  test('formatting invalid CSS on blur does not throw (bug 4)', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.getByRole('tab', { name: 'CSS' }).click();
    await cursorToEnd(page); // outside any /* comment */, so the CSS really is invalid
    // insertText, not type(): typing "{" would auto-insert the closing "}".
    await page.keyboard.insertText('\n.unclosed { color: red;');
    await page.getByRole('tab', { name: 'Front HTML' }).click(); // blur → format
    await page.getByRole('tab', { name: 'CSS' }).click();
    // Control: the invalid CSS really is in the working copy. (CodeMirror only
    // renders visible lines, so read the saved copy rather than the DOM.)
    expect(await page.evaluate(() => localStorage.getItem('ankiCardDesigner.cardCss'))).toContain('.unclosed { color: red;');
    expect(errors).toEqual([]);
  });
});
