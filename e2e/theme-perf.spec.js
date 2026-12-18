import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign, isolateFromNetwork, waitForStableRender } from './helpers.js';

// Themes that include a tachyons CDN @import in their CSS
const TACHYONS_THEMES = ['8 Bit Console', 'Beach Night Poster', 'Blackboard and Chalk'];

// Visual snapshot themes — representatively different aesthetics
const SNAPSHOT_THEMES = ['8 Bit Console', 'Blackboard and Chalk', 'Index Card', 'Code Rain'];

test.describe('Tachyons — no CDN requests', () => {
  test('loading tachyons-themed cards fires zero requests to unpkg.com', async ({ page }) => {
    const unpkgRequests = [];
    page.on('request', req => {
      if (req.url().includes('unpkg.com')) unpkgRequests.push(req.url());
    });

    await gotoFresh(page);

    for (const theme of TACHYONS_THEMES) {
      await switchDesign(page, theme);
    }

    expect(unpkgRequests).toHaveLength(0);
  });
});

test.describe('Visual snapshots', () => {
  test.beforeEach(async ({ page }) => {
    // Rendering must not depend on the network or on live embeds (Code Rain
    // embeds an animated page from rezmason.github.io): block everything
    // non-local and give remote images a fixed local picture.
    await isolateFromNetwork(page);
  });

  for (const theme of SNAPSHOT_THEMES) {
    test(`card preview renders for theme: ${theme}`, async ({ page }) => {
      await gotoFresh(page);
      await switchDesign(page, theme);
      await waitForStableRender(page);

      const card = page.locator('.card-container');
      await expect(card).toHaveScreenshot(`${theme}.png`, { animations: 'disabled' });
    });
  }
});
