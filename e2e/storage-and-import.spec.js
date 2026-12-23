// Saved-work storage keys, and importing designs that contain scripts.
import { test, expect } from '@playwright/test';
import { gotoFresh, designName, previewFrame, waitForPreview } from './helpers.js';

const PREFIX = 'ankiCardDesigner.';

test.describe('Saved work from before the key prefix', () => {
  test('a returning user gets the design they saved under the old keys', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; // seed once, not on reloads
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      Object.entries({
        designName: 'My Old Design', frontHtml: '<p class="old-front">{{term}} old</p>', backHtml: '{{FrontSide}}',
        cardCss: '.old-front { color: red }', designModified: 'true', activeTab: 'cardCss', viewSide: 'front', cardIndex: '1',
      }).forEach(([k, v]) => localStorage.setItem(k, v));
    });
    await page.goto('/');
    await expect(designName(page)).toHaveText('My Old Design');
    await expect(previewFrame(page).locator('.old-front')).toBeVisible();
    expect(await page.evaluate((p) => localStorage.getItem(`${p}designName`), PREFIX)).toBe('My Old Design');
    expect(await page.evaluate(() => localStorage.getItem('designName')), 'old key left in place').toBe('My Old Design');
  });

  test('control: with no saved work, the default design loads', async ({ page }) => {
    await gotoFresh(page);
    await expect(designName(page)).not.toHaveText('My Old Design');
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith('ankiCardDesigner.')))).toEqual([]);
  });
});

// Each payload records itself on the designer's window if it runs.
const SCRIPTED = {
  designName: 'Scripted Import',
  frontHtml: [
    '<p class="kept">{{term}} still here</p>',
    '<img src="does-not-exist.png" onerror="parent.__hits.push(\'onerror\')">',
    '<details open ontoggle="parent.__hits.push(\'ontoggle\')"><summary>s</summary></details>',
    '<iframe srcdoc="<script>parent.parent.__hits.push(\'srcdoc\')</script>"></iframe>',
    '<a id="js-link" href="javascript:parent.__hits.push(\'js-url\')">link</a>',
  ].join('\n'),
  backHtml: '{{FrontSide}}',
  cardCss: '.kept { color: green }',
};
const CLEAN = { designName: 'Clean Import', frontHtml: '<p class="clean">{{term}}</p>', backHtml: '{{FrontSide}}', cardCss: '' };

async function importDesign(page, design) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByTitle('Load Design').click();
  await (await chooser).setFiles({ name: 'design.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(design)) });
}

async function hitsAfterRender(page) {
  await waitForPreview(page);
  await previewFrame(page).locator('#js-link').evaluate((a) => a.click()).catch(() => {});
  await page.waitForTimeout(500); // let onerror/onload/srcdoc fire
  return page.evaluate(() => [...window.__hits].sort());
}

test.describe('Importing a design with scripts', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => { window.__hits = []; });
    await gotoFresh(page);
  });

  test('asks first, listing what it found', async ({ page }) => {
    await importDesign(page, SCRIPTED);
    const dialog = page.getByRole('dialog', { name: 'This design contains scripts' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('list', { name: 'Scripts found' })).toContainText('onerror handler on <img>');
    await expect(dialog.getByRole('list', { name: 'Scripts found' })).toContainText('srcdoc on <iframe>');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  });

  test('control: "Load with scripts" runs every payload', async ({ page }) => {
    await importDesign(page, SCRIPTED);
    await page.getByRole('button', { name: 'Load with scripts' }).click();
    await expect(designName(page)).toHaveText('Scripted Import');
    expect(await hitsAfterRender(page)).toEqual(['js-url', 'onerror', 'ontoggle', 'srcdoc']);
  });

  test('"Load without scripts" runs none of them and keeps the rest', async ({ page }) => {
    await importDesign(page, SCRIPTED);
    await page.getByRole('button', { name: 'Load without scripts' }).click();
    await expect(designName(page)).toHaveText('Scripted Import');
    await expect(previewFrame(page).locator('.kept')).toContainText('still here');
    expect(await hitsAfterRender(page)).toEqual([]);
  });

  test('Cancel keeps the current design', async ({ page }) => {
    const before = await designName(page).textContent();
    await importDesign(page, SCRIPTED);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(designName(page)).toHaveText(before);
  });

  test('a design without scripts loads without asking', async ({ page }) => {
    await importDesign(page, CLEAN);
    await expect(designName(page)).toHaveText('Clean Import');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('Export', () => {
  test('downloads the current design as a file that imports back unchanged', async ({ page }) => {
    await gotoFresh(page);
    const name = await designName(page).textContent();
    const download = page.waitForEvent('download');
    await page.getByTitle('Save Design').click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(`${name}.json`);
    const exported = JSON.parse(await (await import('node:fs')).promises.readFile(await file.path(), 'utf8'));
    expect(exported.designName).toBe(name);
    expect(exported.cardCss.length).toBeGreaterThan(100);
    // ...and is the working copy, as saved.
    const saved = await page.evaluate(() => localStorage.getItem('ankiCardDesigner.cardCss'));
    expect(exported.cardCss).toBe(saved);
  });
});

test.describe('Importing files that are not designs', () => {
  for (const [label, content, message] of [
    ['not JSON', 'this is not json', 'This file is not valid JSON.'],
    ['JSON but not a design', '{"hello":"world"}', 'This file is not a card design (it has no frontHtml, backHtml or cardCss).'],
    ['from a newer version', '{"formatVersion":99,"designName":"Future","frontHtml":""}', /saved by a newer version of the designer \(format 99/],
  ]) {
    test(`${label}: says why, and keeps the current design`, async ({ page }) => {
      await gotoFresh(page);
      const before = await designName(page).textContent();
      const alertText = new Promise((resolve) => page.once('dialog', async (d) => { resolve(d.message()); await d.dismiss(); }));
      const chooser = page.waitForEvent('filechooser');
      await page.getByTitle('Load Design').click();
      await (await chooser).setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(content) });
      expect(await alertText).toMatch(message);
      await expect(designName(page)).toHaveText(before);
    });
  }
});
