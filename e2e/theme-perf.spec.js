import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign, isolateFromNetwork, waitForStableRender } from './helpers.js';

// Themes that include a tachyons CDN @import in their CSS
const TACHYONS_THEMES = ['8 Bit Console', 'Beach Night Poster', 'Blackboard and Chalk'];

// Themes that use Google Fonts (for dedup tests)
const FONT_THEMES = ['Blackboard and Chalk', 'Beach Night Poster', 'Index Card'];

// Visual snapshot themes — representatively different aesthetics
const SNAPSHOT_THEMES = ['8 Bit Console', 'Blackboard and Chalk', 'Index Card', 'Code Rain'];

/** Extract all font URLs currently in <style id="dynamic-imports"> */
async function getInjectedImportUrls(page) {
  return page.evaluate(() => {
    const tag = document.getElementById('dynamic-imports');
    if (!tag) return [];
    return [...tag.textContent.matchAll(/url\(['"]?([^'")\s]+)['"]?\)/g)].map(m => m[1]);
  });
}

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

test.describe('Import deduplication', () => {
  test('dynamic-imports accumulator has no duplicate URLs after repeated theme switches', async ({ page }) => {
    await gotoFresh(page);

    // Switch through font themes twice to exercise dedup
    for (const theme of [...FONT_THEMES, ...FONT_THEMES]) {
      await switchDesign(page, theme);
    }

    const urls = await getInjectedImportUrls(page);
    const uniqueUrls = new Set(urls);

    // Every URL should appear exactly once
    expect(urls.length).toBe(uniqueUrls.size);
  });

  test('switching back to the same theme adds no new imports', async ({ page }) => {
    await gotoFresh(page);

    // Load two distinct themes to populate the accumulator
    await switchDesign(page, 'Blackboard and Chalk');
    await switchDesign(page, 'Index Card');

    // Snapshot the accumulator after both themes are loaded
    const urlsMid = await getInjectedImportUrls(page);

    // Switch back to the already-seen theme — no new URLs should be added
    await switchDesign(page, 'Blackboard and Chalk');
    const urlsAfter = await getInjectedImportUrls(page);

    expect(urlsAfter.length).toBe(urlsMid.length);
  });
});

test.describe('Performance budget', () => {
  test('applyStyles runs under 100ms per call after 5 theme switches', async ({ page }) => {
    await gotoFresh(page);

    const themes = ['Blackboard and Chalk', 'Beach Night Poster', 'Index Card', '8 Bit Console', 'Code Rain'];
    for (const theme of themes) {
      await switchDesign(page, theme);
    }

    const durations = await page.evaluate(() =>
      performance.getEntriesByName('applyStyles').map(e => e.duration)
    );

    expect(durations.length).toBeGreaterThan(0);
    for (const d of durations) {
      expect(d).toBeLessThan(100);
    }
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
