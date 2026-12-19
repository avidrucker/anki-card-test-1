// Switching design should never show a half-loaded card: no frame with the
// new design's text in a fallback font, and no blank preview in between.
import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign, waitForStableRender } from './helpers.js';
import { serveOffline } from './support/offline.js';

const FONT_DELAY_MS = 800;

/** Sample the visible preview at every animation frame. */
async function startSampling(page) {
  await page.evaluate(() => {
    const s = { frames: 0, fallbackFont: 0, blank: 0, firstGood: null, t0: performance.now(), done: false };
    window.__samples = s;
    const tick = () => {
      const doc = document.querySelector('iframe[title="Card preview"]')?.contentDocument;
      if (doc) {
        s.frames++;
        const isNew = doc.getElementById('card-css-imports')?.textContent.includes('Bangers');
        const root = doc.getElementById('card-root');
        if (!root || root.children.length === 0) s.blank++;
        else if (isNew) {
          const loaded = [...doc.fonts].some((f) => f.family.replace(/"/g, '') === 'Bangers' && f.status === 'loaded');
          if (!loaded) s.fallbackFont++;
          else if (s.firstGood === null) s.firstGood = Math.round(performance.now() - s.t0);
        }
      }
      if (!s.done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return async () => page.evaluate(() => { window.__samples.done = true; return window.__samples; });
}

test.describe('Switching design', () => {
  test.beforeEach(async ({ page }) => {
    await serveOffline(page);
    // Slow font files, as on a real network, so a half-loaded state would be visible.
    await page.route(/test-fonts\.invalid|\.woff2?(\?|$)/, async (route) => {
      await new Promise((r) => setTimeout(r, FONT_DELAY_MS));
      await route.fallback();
    });
    await gotoFresh(page);
    await switchDesign(page, 'Index Card');
    await waitForStableRender(page);
  });

  test('shows the new design only once its fonts have loaded, never blank', async ({ page }) => {
    const stop = await startSampling(page);
    await page.selectOption('select', { label: 'Halftone Comics' });
    await expect.poll(async () => (await page.evaluate(() => window.__samples.firstGood)) !== null, { timeout: 10000 }).toBe(true);
    await page.waitForTimeout(200);
    const s = await stop();
    console.log(`switch samples: ${JSON.stringify(s)}`);
    expect(s.frames, 'frames sampled').toBeGreaterThan(10);
    expect(s.fallbackFont, 'frames showing the new design in a fallback font').toBe(0);
    expect(s.blank, 'frames with a blank preview').toBe(0);
  });

  test('control: a design whose fonts never load still appears (after a time limit)', async ({ page }) => {
    await page.route(/test-fonts\.invalid|\.woff2?(\?|$)/, () => new Promise(() => {})); // hang forever
    await page.selectOption('select', { label: 'Halftone Comics' });
    await expect.poll(() => page.evaluate(() => {
      const doc = document.querySelector('iframe[title="Card preview"]').contentDocument;
      return doc.getElementById('card-css-imports').textContent.includes('Bangers') && doc.getElementById('card-root').children.length > 0;
    }), { timeout: 5000 }).toBe(true);
  });
});

test.describe('Built-in designs are fetched in the background', () => {
  test('after the first design, the rest are fetched once; switching then fetches nothing', async ({ page }) => {
    await serveOffline(page);
    const designRequests = [];
    page.on('request', (r) => {
      const name = decodeURIComponent(new URL(r.url()).pathname.split('/').pop());
      if (name.endsWith('.json') && name !== 'dummy_card_data.json') designRequests.push(name);
    });
    await gotoFresh(page);
    const catalogSize = await page.locator('select option:not([value=""])').count();
    // Control: the probe sees design requests (the first design's, at least).
    await expect.poll(() => designRequests.length, { timeout: 15000 }).toBe(catalogSize);
    expect(new Set(designRequests).size, 'each design fetched once').toBe(catalogSize);
    const before = designRequests.length;
    await switchDesign(page, 'Halftone Comics');
    await switchDesign(page, 'Index Card');
    expect(designRequests.length, 'requests while switching').toBe(before);
  });
});
