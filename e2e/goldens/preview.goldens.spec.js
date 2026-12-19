// Designer-preview goldens: the card preview inside the designer app (the
// sandboxed iframe with the designer's inherited styles), for a few designs
// with very different techniques. Design goldens (designs.goldens.spec.js)
// cover every design in Anki's own page structure.
import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign, waitForStableRender } from '../helpers.js';
import { serveOffline } from '../support/offline.js';
import { skipUntilGoldensExist } from '../support/goldens.js';

const THEMES = ['8 Bit Console', 'Blackboard and Chalk', 'Index Card', 'Code Rain'];

test.describe('designer preview goldens', () => {
  // Playwright requires an object pattern as the first parameter.
  // eslint-disable-next-line no-empty-pattern
  test.beforeEach(({}, testInfo) => skipUntilGoldensExist(testInfo));

  for (const theme of THEMES) {
    test(`preview: ${theme}`, async ({ page }) => {
      const offline = await serveOffline(page);
      await gotoFresh(page);
      await switchDesign(page, theme);
      await waitForStableRender(page);
      expect(offline.missingFonts).toEqual([]);
      expect(offline.blocked).toEqual([]);
      await expect(page.locator('.card-container')).toHaveScreenshot(`${theme}.png`, { animations: 'disabled' });
    });
  }
});
