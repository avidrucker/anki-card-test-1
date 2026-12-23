// Blackboard and Chalk lists Chalkduster first. Apple's licence does not let
// this project serve Chalkduster, so only devices that have it installed
// (macOS, iOS) use it; everywhere else the text must fall back to the
// served Schoolbell Chalk, not to a generic cursive font.
// (The macOS half runs on a macOS CI runner: e2e/goldens/apple.goldens.spec.js.)
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openCard } from './helpers.js';
import { serveOffline } from './support/offline.js';
import { platformFontsForFamily } from './support/platformFonts.js';

test.skip(process.platform === 'darwin', 'macOS has Chalkduster installed; see apple.goldens.spec.js');

test('without Chalkduster installed, the text is drawn in Schoolbell Chalk', async ({ page }) => {
  await serveOffline(page);
  const { failedRequests } = await openCard(page, { design: 'Blackboard and Chalk', card: 1, side: 'front', env: 'ankidroid' });
  expect(failedRequests).toEqual([]);
  const { text, fonts } = await platformFontsForFamily(page, 'Chalkduster');
  expect(text.length).toBeGreaterThan(3);
  expect(fonts.map((f) => [f.familyName, f.isCustomFont])).toEqual([['Schoolbell Chalk', true]]);
});

test('control: with a font named Chalkduster available, it is used first', async ({ page }) => {
  await serveOffline(page);
  // Stand-in for an installed Chalkduster: plain Schoolbell, named Chalkduster.
  const base = JSON.parse(readFileSync('public/Blackboard and Chalk.json', 'utf8'));
  const standIn = '@font-face { font-family: Chalkduster; src: url("https://stand-in.invalid/chalkduster.woff2") format("woff2"); }\n';
  await page.route('https://stand-in.invalid/**', (r) => r.fulfill({
    body: readFileSync('e2e/fixtures/schoolbell-regular.woff2'), contentType: 'font/woff2' }));
  // Appended: an @font-face may come anywhere (an @import may not).
  const cardCss = base.cardCss + '\n' + standIn;
  await page.route('**/Chalk%20Stand-in.json', (r) => r.fulfill({ json: { ...base, cardCss } }));
  await openCard(page, { design: 'Chalk Stand-in', card: 1, side: 'front', env: 'ankidroid' });
  const { fonts } = await platformFontsForFamily(page, 'Chalkduster');
  expect(fonts.map((f) => [f.familyName, f.isCustomFont])).toEqual([['Schoolbell', true]]);
});
