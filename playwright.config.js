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
      // Behaviour tests: run anywhere.
      name: 'chromium',
      use: { browserName: 'chromium' },
      testIgnore: /(goldens|responsive)\.spec\.js$/,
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
      // Goldens that need macOS's own fonts (Chalkduster, which this project
      // may not serve): made and compared on CI's macOS runner.
      name: 'goldens-apple',
      use: { browserName: 'chromium' },
      testMatch: /\.apple-goldens\.spec\.js$/,
      snapshotPathTemplate: '{testDir}/goldens/__goldens__/{testFileName}/{arg}{ext}',
    },
    {
      // Layout audit of every design at phone, tablet and desktop sizes (~10 min).
      name: 'responsive',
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
