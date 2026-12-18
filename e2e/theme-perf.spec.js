import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign } from './helpers.js';

// Themes that include a tachyons CDN @import in their CSS
const TACHYONS_THEMES = ['8 Bit Console', 'Beach Night Poster', 'Blackboard and Chalk'];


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
