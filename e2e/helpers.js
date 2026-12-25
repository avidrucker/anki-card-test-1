import { expect } from '@playwright/test';
import { settleAndFreeze } from './support/stability.js';

/**
 * Open the app with empty localStorage and wait until the first design is
 * loaded and the editor (loaded on demand) is showing it.
 */
export async function gotoFresh(page) {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');
  await expect(designName(page)).not.toHaveText('');
  await expect(page.getByRole('tab', { selected: true }).first()).toBeVisible();
  await expect(editor(page)).toBeVisible();
}

export const designName = (page) => page.getByTitle('Click here to name your design');

/**
 * Pick a design and wait until the app has actually loaded it.
 * The design-name heading only changes once the theme JSON has been fetched and
 * applied, so assertions made after this see the new design, not the old one.
 */
export async function switchDesign(page, label) {
  await page.selectOption('select', { label });
  await expect(designName(page)).toHaveText(label);
}

/** Name of the selected tab in a tablist ("Editor" or "Preview side"). */
export async function selectedTab(page, tablist) {
  return page
    .getByRole('tablist', { name: tablist })
    .getByRole('tab', { selected: true })
    .textContent();
}

export const previewFrame = (page) => page.frameLocator('iframe[title="Card preview"]');

/** Wait until the preview frame shows the latest render the app sent it. */
export async function waitForPreview(page) {
  const frame = page.locator('iframe[title="Card preview"]');
  await expect(frame).toHaveAttribute('data-render-id', /\d+/);
  // Compare both ids in one step: the app may send more renders while we wait.
  await expect.poll(() => frame.evaluate((el) =>
    el.dataset.renderId === el.contentDocument?.documentElement.dataset.renderId
  )).toBe(true);
}

/** Wait until the preview has rendered, then settle and freeze every frame. */
export async function waitForStableRender(page) {
  await waitForPreview(page);
  for (const frame of page.frames()) {
    await frame.evaluate(settleAndFreeze).catch(() => {}); // placeholder frames may be gone
  }
}

/** The CodeMirror editor's content element. */
export const editor = (page) => page.locator('.cm-content');

/** Put the cursor at the end of the editor's first line. */
export async function cursorToEndOfFirstLine(page) {
  await editor(page).locator('.cm-line').first().click();
  await page.keyboard.press('End');
}

/** Put the cursor at the very end of the editor's document. */
export async function cursorToEnd(page) {
  await editor(page).locator('.cm-line').first().click();
  await page.keyboard.press('ControlOrMeta+End');
}

/** URL of the card harness page. */
export function harnessUrl({ design, card = 1, side = 'back', env = 'desktop' }) {
  const q = new URLSearchParams({ design, card: String(card), side, env });
  return `e2e/harness/card.html?${q}`;
}

/**
 * Open a card in the harness and wait until it has fully settled: content
 * inserted, every request finished (fonts, @imports, images), fonts ready,
 * all animations frozen, and two frames painted. Returns local requests that failed (404s etc.);
 * requests blocked on purpose by serveOffline (ERR_FAILED) are not listed.
 */
export async function openCard(page, opts) {
  const failed = [];
  const onResponse = (res) => { if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`); };
  const onFailed = (req) => { if (!req.failure()?.errorText.includes('ERR_FAILED')) failed.push(`${req.failure()?.errorText} ${req.url()}`); };
  page.on('response', onResponse);
  page.on('requestfailed', onFailed);
  await page.goto(harnessUrl(opts));
  await expect(page.locator('html')).toHaveAttribute('data-rendered', 'true');
  await page.waitForLoadState('networkidle');
  await page.evaluate(settleAndFreeze);
  page.off('response', onResponse);
  page.off('requestfailed', onFailed);
  return { failedRequests: failed };
}
