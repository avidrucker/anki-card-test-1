// Work the editor and preview should NOT redo on every keystroke.
// Each test has a control arm showing the probe detects the work when it
// legitimately happens, so a passing prove arm is not vacuous.
import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign, editor, previewFrame, waitForPreview } from './helpers.js';
import { serveOffline } from './support/offline.js';

/**
 * Count dispatches on the current EditorView, and how many reconfigured it
 * (what @uiw/react-codemirror does whenever its `extensions` prop changes
 * identity). A reconfiguration is detected by the editor state's internal
 * configuration object being replaced; ordinary transactions (typing,
 * autocompletion) keep it. EditorView binds dispatch per instance, so the
 * instance is patched.
 */
async function countDispatches(page) {
  await page.evaluate(() => {
    // cmView is CodeMirror's internal back-pointer from the DOM; used only here.
    const view = document.querySelector('.cm-content').cmView.view;
    const dispatch = view.dispatch;
    window.__dispatches = { all: 0, reconfigure: 0 };
    view.dispatch = (...specs) => {
      const config = view.state.config;
      window.__dispatches.all++;
      const result = dispatch(...specs);
      if (view.state.config !== config) window.__dispatches.reconfigure++;
      return result;
    };
  });
  return () => page.evaluate(() => window.__dispatches);
}

test.describe('Editor and preview work per keystroke', () => {
  test.beforeEach(async ({ page }) => {
    await serveOffline(page);
    await gotoFresh(page);
  });

  test('typing does not reconfigure the editor', async ({ page }) => {
    await page.getByRole('tab', { name: 'CSS' }).click();
    await editor(page).locator('.cm-line').first().click();
    const counts = await countDispatches(page);
    for (const ch of 'abcdefghij') { await page.keyboard.type(ch); await page.waitForTimeout(30); }
    await waitForPreview(page);
    const { all, reconfigure } = await counts();
    // Control: the hook sees this editor's transactions (one per character at least).
    expect(all, 'dispatches seen while typing 10 characters').toBeGreaterThanOrEqual(10);
    expect(reconfigure, 'reconfigurations while typing 10 characters').toBe(0);
  });

  /** Record, at the frame after each CSS change, whether Bangers is still loaded. */
  async function watchBangers(page) {
    const frame = previewFrame(page);
    await expect.poll(() => frame.locator('body').evaluate(() =>
      [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Bangers' && f.status === 'loaded'))).toBe(true);
    await frame.locator('body').evaluate(() => {
      window.__fontSamples = [];
      const loaded = () => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Bangers' && f.status === 'loaded');
      new MutationObserver(() => requestAnimationFrame(() => window.__fontSamples.push(loaded())))
        .observe(document.head, { childList: true, characterData: true, subtree: true });
    });
    return () => frame.locator('body').evaluate(() => window.__fontSamples);
  }

  test('editing CSS outside the @imports keeps the design fonts loaded', async ({ page }) => {
    await switchDesign(page, 'Halftone Comics');
    await page.getByRole('tab', { name: 'CSS' }).click();
    const samples = await watchBangers(page);
    await editor(page).locator('.cm-line').last().click();
    await page.keyboard.press('ControlOrMeta+End');
    for (const ch of '\n.zz{}') { await page.keyboard.type(ch); await page.waitForTimeout(100); }
    await waitForPreview(page);
    const s = await samples();
    expect(s.length, 'CSS changes observed').toBeGreaterThan(0);
    expect(s, 'Bangers loaded at the frame after each CSS change').not.toContain(false);
  });

  test('control: editing an @import does reload the imported stylesheet', async ({ page }) => {
    // Slow the stylesheet, as on a real network: served locally with no delay,
    // the reload could finish before the next frame and hide the gap.
    await page.route(/fonts\.googleapis\.com/, async (route) => {
      await new Promise((r) => setTimeout(r, 300));
      await route.fallback();
    });
    await switchDesign(page, 'Halftone Comics');
    await page.getByRole('tab', { name: 'CSS' }).click();
    const samples = await watchBangers(page);
    // The import may be outside CodeMirror's rendered viewport: place the cursor
    // just after "&display=swap" with the editor's own API, then type normally.
    await editor(page).locator('.cm-line').first().click();
    await page.evaluate(() => {
      const view = document.querySelector('.cm-content').cmView.view;
      const at = view.state.doc.toString().indexOf('&display=swap') + '&display=swap'.length;
      view.dispatch({ selection: { anchor: at }, scrollIntoView: true });
    });
    await page.keyboard.press('Backspace'); // "&display=swap" -> "&display=swa": a new URL
    await waitForPreview(page);
    await expect.poll(samples, { message: 'reload observed' }).toContain(false);
    // ...and the fonts come back from the edited import.
    await expect.poll(() => previewFrame(page).locator('body').evaluate(() =>
      [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Bangers' && f.status === 'loaded'))).toBe(true);
  });
});

test.describe('Prettier loads on first use', () => {
  test('not downloaded at start; downloaded and used when an editor loses focus', async ({ page }) => {
    await serveOffline(page);
    const prettierRequests = [];
    page.on('request', (r) => { if (/prettier/i.test(r.url())) prettierRequests.push(r.url()); });
    await gotoFresh(page);
    await switchDesign(page, 'Index Card');
    await waitForPreview(page);
    expect(prettierRequests, 'Prettier requested while loading').toEqual([]);

    // Use: make the CSS badly formatted, then blur. Formatting must still happen.
    await page.getByRole('tab', { name: 'CSS' }).click();
    await editor(page).locator('.cm-line').first().click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type('\n.zz{color:red}');
    await page.getByRole('tab', { name: 'Front HTML' }).click(); // blur -> format
    await page.getByRole('tab', { name: 'CSS' }).click();
    // The end of the stylesheet may be outside the editor's rendered viewport.
    await expect.poll(() => page.evaluate(() => document.querySelector('.cm-content')?.cmView?.view.state.doc.toString() ?? ''))
      .toContain('.zz {\n  color: red;\n}');
    expect(prettierRequests.length, 'Prettier requested on first format').toBeGreaterThan(0);
  });
});
