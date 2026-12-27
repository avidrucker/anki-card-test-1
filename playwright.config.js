import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  // Per-pixel colour threshold for screenshots. The default (0.2) misses
  // changes in low-contrast text (dark text on a dark sky scores ~330 on
  // pixelmatch's YIQ scale, under 0.2's cutoff of ~1400). 0 flags Chrome's
  // occasional 1/255 anti-aliasing jitter on composited layers (~0.5).
  // 0.01 (cutoff ~3.5) sits between the two.
  expect: { toHaveScreenshot: { threshold: 0.01 } },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://localhost:15173/anki-card-test-1/',
  },
  projects: [
    {
      // Research measurements, run by hand only (pnpm exec playwright test
      // --project=research); not run in CI. See e2e/research/.
      name: 'research',
      testMatch: /\.research\.js$/,
      use: { browserName: 'chromium' },
    },
    {
      // Behaviour tests: run anywhere.
      name: 'chromium',
      use: { browserName: 'chromium' },
      testIgnore: /\.(goldens|responsive)\.spec\.js$/,
    },
    {
      // Screenshot goldens: compared only in Playwright's Docker image
      // (CI, or `pnpm goldens` locally), where they were made.
      name: 'goldens',
      use: { browserName: 'chromium' },
      testMatch: /\.goldens\.spec\.js$/,
      snapshotPathTemplate: '{testDir}/goldens/__goldens__/{testFileName}/{arg}{ext}',
    },
    {
      // Layout audit of every design at phone, tablet and desktop sizes
      // (about 14 minutes in one CI job). One test per design, all in one
      // file: fullyParallel lets --shard split those tests across CI jobs
      // (without it, a shard gets whole files) and lets local runs use
      // several workers.
      name: 'responsive',
      fullyParallel: true,
      use: { browserName: 'chromium' },
      testMatch: /\.responsive\.spec\.js$/,
    },
  ],
  webServer: {
    command: 'pnpm exec vite --port 15173 --strictPort',
    url: 'http://localhost:15173/anki-card-test-1/',
    reuseExistingServer: false,
  },
});
