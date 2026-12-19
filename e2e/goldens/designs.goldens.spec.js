// Design goldens: a reference screenshot of every built-in design, both sides,
// on a phone (AnkiDroid's page) and on desktop (Anki desktop's reviewer page).
// A change to a theme, the template engine or the sample data that alters how
// a card looks fails here until the goldens are deliberately updated.
//
// Rendered in the harness (e2e/harness/) inside each app's page structure,
// with all fonts and media served locally and all motion frozen. Goldens are
// made and compared in Playwright's Docker image; see README "Design goldens".
import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openCard } from '../helpers.js';
import { serveOffline } from '../support/offline.js';
import { skipUntilGoldensExist } from '../support/goldens.js';
import { VIEWPORTS } from '../harness/environments.js';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const THEMES = readdirSync(PUBLIC).filter((f) => f.endsWith('.json') && f !== 'dummy_card_data.json')
  .map((f) => f.slice(0, -5)).sort();
const CARD = 1; // 猫 (cat): every field filled, a picture, several tags
const TARGETS = [
  { env: 'ankidroid', viewport: VIEWPORTS.ankidroid[0] },
  { env: 'desktop', viewport: VIEWPORTS.desktop[0] },
];
// Known rendering noise. Glowing Blue Circuits (desktop, front) differs by
// exactly 13 pixels in the same 8x7 px spot (x 34-41, y 275-281: the glowing
// box's edge) in some CI runs with no change to the design or the harness
// (seen 3 times, on PRs that do not touch rendering). Allow that much there
// only; a real change to a design differs by far more pixels.
const MAX_DIFF_PIXELS = { 'Glowing Blue Circuits|desktop-1280|front': 20 };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

test.describe('design goldens', () => {
  // Playwright requires an object pattern as the first parameter.
  // eslint-disable-next-line no-empty-pattern
  test.beforeEach(({}, testInfo) => skipUntilGoldensExist(testInfo));

  for (const theme of THEMES) {
    for (const { env, viewport } of TARGETS) {
      for (const side of ['front', 'back']) {
        test(`${theme} · ${viewport.name} · ${side}`, async ({ page }) => {
          await page.setViewportSize(viewport);
          const offline = await serveOffline(page);
          const { failedRequests } = await openCard(page, { design: theme, card: CARD, side, env });
          expect(failedRequests, 'every local file the design uses loads').toEqual([]);
          expect(offline.missingFonts, 'every Google Font is available offline').toEqual([]);
          expect(offline.blocked, 'no unexpected remote requests').toEqual([]);
          await expect(page).toHaveScreenshot([slug(theme), `${viewport.name}-${side}.png`], {
            fullPage: true,
            animations: 'disabled',
            // Near-exact comparison (see playwright.config.js).
            threshold: 0.01,
            maxDiffPixels: MAX_DIFF_PIXELS[`${theme}|${viewport.name}|${side}`] ?? 0,
          });
        });
      }
    }
  }
});
