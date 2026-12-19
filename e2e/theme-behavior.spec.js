import { test, expect } from '@playwright/test';
import { gotoFresh, switchDesign, selectedTab } from './helpers.js';

const editorTab = (page) => selectedTab(page, 'Editor');
const previewSide = (page) => selectedTab(page, 'Preview side');

test.describe('Design switching preserves editor tab and view (issue 13)', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFresh(page);
  });

  test('default state is Back HTML tab + Back View', async ({ page }) => {
    expect(await editorTab(page)).toBe('Back HTML');
    expect(await previewSide(page)).toBe('Back View');
  });

  const cases = [
    { start: ['Front HTML'], design: 'Index Card', tab: 'Front HTML', side: 'Front View' },
    { start: ['CSS'], design: 'Index Card', tab: 'CSS', side: 'Back View' },
    { start: ['Front View'], design: 'Index Card', tab: 'Front HTML', side: 'Front View' },
    { start: ['Front HTML', 'Front View'], design: 'Blackboard and Chalk', tab: 'Front HTML', side: 'Front View' },
    { start: [], design: 'Blackboard and Chalk', tab: 'Back HTML', side: 'Back View' },
  ];

  for (const { start, design, tab, side } of cases) {
    test(`after [${start.join(', ') || 'defaults'}] → ${design}: stays on ${tab} + ${side}`, async ({ page }) => {
      for (const name of start) await page.getByRole('tab', { name }).click();
      // Control: the starting state is what we think it is before switching.
      expect(await editorTab(page)).toBe(tab);
      expect(await previewSide(page)).toBe(side);

      await switchDesign(page, design);

      expect(await editorTab(page)).toBe(tab);
      expect(await previewSide(page)).toBe(side);
    });
  }

  test('switching design survives a slow theme fetch', async ({ page }) => {
    // Simulates a slow network / CI runner. With a fixed sleep instead of
    // switchDesign's wait, this test would read the tabs before the new design
    // arrived and pass even if loading a design reset them.
    await page.route(/Index%20Card\.json$/, async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.continue();
    });
    await page.getByRole('tab', { name: 'Front HTML' }).click();
    await switchDesign(page, 'Index Card');
    expect(await editorTab(page)).toBe('Front HTML');
    expect(await previewSide(page)).toBe('Front View');
  });
});
