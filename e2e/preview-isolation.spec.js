import { test, expect } from '@playwright/test';
import { gotoFresh, designName, previewFrame, waitForPreview } from './helpers.js';

// References a field: like Anki, a front that uses no non-empty field is "blank".
const HTML = '<div class="wrap"><p class="probe">{{term}}</p></div>';

/**
 * Import a one-off design through the app's own Import button. Each test gets
 * its own minimal CSS so one CSS defect cannot mask or cause another test's result.
 */
async function importDesign(page, cardCss, html = HTML) {
  const design = { designName: 'Isolation Probe', frontHtml: html, backHtml: html, cardCss };
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import' }).click();
  await (await chooser).setFiles({
    name: 'probe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(design)),
  });
  await expect(designName(page)).toHaveText('Isolation Probe');
  await waitForPreview(page);
}

const probe = (page) => previewFrame(page).locator('.probe');
const color = (locator) => locator.evaluate((e) => getComputedStyle(e).color);

test.describe('Card preview is isolated from the designer and renders CSS as written', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFresh(page);
  });

  test('comma selectors and :root do not style the designer (BUG-001 class)', async ({ page }) => {
    const appLabel = page.getByText(/^Data \d+$/);
    const before = await color(appLabel);
    expect(before).not.toBe('rgb(255, 0, 0)'); // control: not red to begin with

    await importDesign(page, ':root { --probe-leak: 1; }\nh1, p { color: rgb(255, 0, 0); }');

    await expect(probe(page)).toHaveCSS('color', 'rgb(255, 0, 0)'); // control: rule applies in the card
    expect(await color(appLabel)).toBe(before);
    expect(await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--probe-leak'))).toBe('');
  });

  test('@media rules apply inside the card', async ({ page }) => {
    await importDesign(page,
      '.probe { color: rgb(255, 0, 0); }\n@media (min-width: 1px) { .probe { color: rgb(0, 128, 0); } }');
    await expect(probe(page)).toHaveCSS('color', 'rgb(0, 128, 0)');
  });

  test('a "}" inside a CSS string does not break the following rule', async ({ page }) => {
    await importDesign(page,
      '.probe { color: rgb(255, 0, 0); }\n.probe::after { content: "}"; }\n.probe { color: rgb(0, 0, 255); }');
    await expect(probe(page)).toHaveCSS('color', 'rgb(0, 0, 255)');
  });

  test('rules after @keyframes keep their place in the cascade', async ({ page }) => {
    await importDesign(page,
      '.probe { font-size: 20px; }\n@keyframes probe-spin { from { opacity: 0; } to { opacity: 1; } }\n.wrap .probe { font-size: 10px; }\n.probe { font-size: 12px; }');
    // `.wrap .probe` (0,2,0) beats the later `.probe` (0,1,0): 10px, as any browser computes it.
    await expect(probe(page)).toHaveCSS('font-size', '10px');
  });
});
