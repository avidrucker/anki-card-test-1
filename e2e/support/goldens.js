import { test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Golden screenshots depend on the browser build and the OS fallback fonts,
 * so they are made and compared in one environment: Playwright's Docker image
 * (CI, or `npm run goldens` locally). Until a spec has any goldens, skip its
 * tests visibly instead of failing them all; once its folder exists, a
 * missing golden fails as usual.
 */
export function skipUntilGoldensExist(testInfo) {
  // playwright.config.js: goldens/__goldens__/<spec file>/<name>.png
  const specFolder = dirname(testInfo.snapshotPath('x.png'));
  const updating = ['all', 'changed'].includes(testInfo.config.updateSnapshots);
  test.skip(!updating && !existsSync(specFolder),
    'No goldens yet: run `npm run goldens:update` or the CI workflow with update_snapshots (see README).');
}
