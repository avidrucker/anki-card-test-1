import { expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const REMOTE_IMAGE = readFileSync(
  fileURLToPath(new URL('./fixtures/remote-image.png', import.meta.url))
);

const isLocal = (url) => {
  const { hostname, protocol } = new URL(url);
  return protocol === 'data:' || protocol === 'blob:' ||
    hostname === 'localhost' || hostname === '127.0.0.1';
};

/** Open the app with empty localStorage and wait until the first design is loaded. */
export async function gotoFresh(page) {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');
  await expect(designName(page)).not.toHaveText('');
  await expect(page.getByRole('tab', { selected: true }).first()).toBeVisible();
}

export const designName = (page) => page.getByTitle('Click here to name your design');

/**
 * Pick a design and wait until the app has actually loaded it.
 * The design-name heading only changes once the theme JSON has been fetched and
 * applied, so assertions made after this see the new design, not the old one.
 */
export async function switchDesign(page, label) {
  await page.selectOption('select', { label });
  await expect(designName(page)).toHaveText(label);
}

/** Name of the selected tab in a tablist ("Editor" or "Preview side"). */
export async function selectedTab(page, tablist) {
  return page
    .getByRole('tablist', { name: tablist })
    .getByRole('tab', { selected: true })
    .textContent();
}

/**
 * Make rendering independent of the network: every non-local request is
 * blocked, and remote images get a fixed local picture so layout is stable.
 */
export async function isolateFromNetwork(page) {
  await page.route((url) => !isLocal(url.href), (route) =>
    route.request().resourceType() === 'image'
      ? route.fulfill({ contentType: 'image/png', body: REMOTE_IMAGE })
      : route.abort()
  );
}

export const previewFrame = (page) => page.frameLocator('iframe[title="Card preview"]');

/** Wait until the preview frame shows the latest render the app sent it. */
export async function waitForPreview(page) {
  const frame = page.locator('iframe[title="Card preview"]');
  await expect(frame).toHaveAttribute('data-render-id', /\d+/);
  const expected = await frame.getAttribute('data-render-id');
  await expect(previewFrame(page).locator('html')).toHaveAttribute('data-render-id', expected);
}

/** Wait until fonts and images in the page (and same-origin frames) have settled. */
export async function waitForStableRender(page) {
  await waitForPreview(page);
  for (const frame of page.frames()) {
    await frame.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((img) =>
          img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })
        )
      );
    }).catch(() => {}); // cross-origin frames are blocked anyway
  }
}
