// Research for issue 21, question 4: how each design that uses local media
// files looks when those files are missing from Anki's media folder.
// Not a gate: run by hand and read the report.
//   pnpm exec playwright test --project=research
// Output: test-results/research/design-without-media/ (screenshots, report.md, report.json)
//
// Three conditions per design, side and app page (all else as the goldens render it):
//   baseline  every file served (as in the goldens)
//   online    the design's local files missing; web copies (jsDelivr, Google Fonts, Tachyons) still load
//   offline   the local files missing and nothing from the network loads (the worst case)
//   offlineWithFiles  nothing from the network, but the local files present: the
//             offline-vs-offlineWithFiles difference is what the missing files alone cost offline
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { openCard } from '../helpers.js';
import { serveOffline } from '../support/offline.js';
import { VIEWPORTS } from '../harness/environments.js';
import { localMediaReferences } from '../../src/domain/mediaReferences.js';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const OUT = fileURLToPath(new URL('../../test-results/research/design-without-media', import.meta.url));
const CARD = 1;
const TARGETS = [
  { env: 'ankidroid', viewport: VIEWPORTS.ankidroid[0] },
  { env: 'desktop', viewport: VIEWPORTS.desktop[0] },
];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const designs = readdirSync(PUBLIC).filter((f) => f.endsWith('.json') && f !== 'dummy_card_data.json').sort()
  .map((f) => ({ name: f.slice(0, -5), files: [...new Set(localMediaReferences(JSON.parse(readFileSync(`${PUBLIC}/${f}`, 'utf8'))).map((r) => r.file))] }))
  .filter((d) => d.files.length > 0);

// Playwright passes route matchers a URL object.
const isLocalFile = (files) => (u) => {
  return (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
    && files.some((f) => decodeURIComponent(u.pathname).endsWith(`/${f}`));
};
const isRemote = (u) => !['localhost', '127.0.0.1', ''].includes(u.hostname) && u.protocol !== 'data:';

/** Pixels that differ (any channel by more than 8 of 255), counting size differences as changed. */
function diffPixels(a, b) {
  const pa = PNG.sync.read(a), pb = PNG.sync.read(b);
  const w = Math.min(pa.width, pb.width), h = Math.min(pa.height, pb.height);
  let diff = (pa.width * pa.height) - (w * h) + (pb.width * pb.height) - (w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * pa.width + x) * 4, j = (y * pb.width + x) * 4;
    if (Math.abs(pa.data[i] - pb.data[j]) > 8 || Math.abs(pa.data[i + 1] - pb.data[j + 1]) > 8
      || Math.abs(pa.data[i + 2] - pb.data[j + 2]) > 8) diff++;
  }
  return { diff, total: Math.max(pa.width * pa.height, pb.width * pb.height) };
}

const results = [];
test.describe.configure({ mode: 'serial' });

for (const { name, files } of designs) {
  for (const { env, viewport } of TARGETS) {
    for (const side of ['front', 'back']) {
      test(`${name} · ${viewport.name} · ${side}`, async ({ page }) => {
        const shots = {};
        const failed = {};
        for (const condition of ['baseline', 'online', 'offline', 'offlineWithFiles']) {
          await page.setViewportSize(viewport);
          await page.unrouteAll({ behavior: 'ignoreErrors' });
          await serveOffline(page);
          // Routes added later are matched first.
          if (condition === 'online' || condition === 'offline') await page.route(isLocalFile(files), (r) => r.abort());
          if (condition.startsWith('offline')) await page.route(isRemote, (r) => r.abort());
          const { failedRequests } = await openCard(page, { design: name, card: CARD, side, env });
          failed[condition] = failedRequests.length;
          shots[condition] = await page.screenshot({ fullPage: true, animations: 'disabled' });
          const dir = `${OUT}/${slug(name)}`;
          mkdirSync(dir, { recursive: true });
          writeFileSync(`${dir}/${viewport.name}-${side}-${condition}.png`, shots[condition]);
        }
        const online = diffPixels(shots.baseline, shots.online);
        const offline = diffPixels(shots.baseline, shots.offline);
        const filesOffline = diffPixels(shots.offlineWithFiles, shots.offline);
        const size = (b) => { const p = PNG.sync.read(b); return `${p.width}x${p.height}`; };
        results.push({ design: name, files, page: viewport.name, side,
          onlineDiffPct: +(100 * online.diff / online.total).toFixed(2),
          offlineDiffPct: +(100 * offline.diff / offline.total).toFixed(2),
          filesOfflineDiffPct: +(100 * filesOffline.diff / filesOffline.total).toFixed(2),
          sizes: Object.fromEntries(Object.entries(shots).map(([k, v]) => [k, size(v)])),
          baselineFailedRequests: failed.baseline });
        expect(failed.baseline, 'baseline renders with every file').toBe(0);
      });
    }
  }
}

test.afterAll(() => {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/report.json`, JSON.stringify(results, null, 2));
  const rows = results.map((r) => `| ${r.design} | ${r.page} | ${r.side} | ${r.onlineDiffPct}% | ${r.filesOfflineDiffPct}% | ${r.offlineDiffPct}% | ${r.sizes.baseline === r.sizes.online && r.sizes.baseline === r.sizes.offline ? 'same' : `${r.sizes.baseline} / ${r.sizes.online} / ${r.sizes.offline}`} |`);
  writeFileSync(`${OUT}/report.md`, ['| Design | Page | Side | Online, files missing | Offline, due to files | Offline, total | Page size (base / online / offline) |',
    '|---|---|---|---|---|---|---|', ...rows].join('\n') + '\n');
});
