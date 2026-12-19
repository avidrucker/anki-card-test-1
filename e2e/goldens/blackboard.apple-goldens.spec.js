// Blackboard and Chalk as Apple users see it: with Chalkduster, which macOS
// and iOS have installed. Apple's licence does not let this project serve
// Chalkduster, so these goldens can only be made on a Mac: CI's macOS runner
// (job goldens-apple). Everyone else gets Schoolbell Chalk, covered by
// designs.goldens.spec.js (Linux) and e2e/chalk-font.spec.js.
import { test, expect } from '@playwright/test';
import { openCard } from '../helpers.js';
import { serveOffline } from '../support/offline.js';
import { skipUntilGoldensExist } from '../support/goldens.js';
import { platformFontsForFamily } from '../support/platformFonts.js';
import { VIEWPORTS } from '../harness/environments.js';

test.skip(process.platform !== 'darwin', 'Chalkduster is only installed on macOS');

const TARGETS = [
  { env: 'ankidroid', viewport: VIEWPORTS.ankidroid[0] },
  { env: 'desktop', viewport: VIEWPORTS.desktop[0] },
];

test.describe('Blackboard and Chalk on macOS', () => {
  // eslint-disable-next-line no-empty-pattern
  test.beforeEach(({}, testInfo) => skipUntilGoldensExist(testInfo));

  for (const { env, viewport } of TARGETS) {
    for (const side of ['front', 'back']) {
      test(`${viewport.name} · ${side}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const offline = await serveOffline(page);
        const { failedRequests } = await openCard(page, { design: 'Blackboard and Chalk', card: 1, side, env });
        expect(failedRequests).toEqual([]);
        expect(offline.missingFonts).toEqual([]);
        expect(offline.blocked).toEqual([]);
        // The point of these goldens: the installed Chalkduster, not the served fallback.
        const { fonts } = await platformFontsForFamily(page, 'Chalkduster');
        expect(fonts.map((f) => [f.familyName, f.isCustomFont])).toEqual([['Chalkduster', false]]);
        await page.evaluate(() => document.querySelector('[data-font-probe]')?.removeAttribute('data-font-probe'));
        await expect(page).toHaveScreenshot(['blackboard-and-chalk', `${viewport.name}-${side}.png`], {
          fullPage: true,
          animations: 'disabled',
        });
      });
    }
  }
});
