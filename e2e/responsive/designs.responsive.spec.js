// Responsive check: every built-in design, every sample card, both sides, at
// phone, tablet and desktop sizes, in each app's page structure. Fails on
// layout errors (sideways scrolling, cut-off or covered text, distorted or
// broken images) unless listed in known-issues.json; reports warnings
// (contrast, overlaps, broken words, small text or tap targets) without failing.
import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openCard } from '../helpers.js';
import { serveOffline } from '../support/offline.js';
import { auditLayout } from '../support/layoutAudit.js';
import { findLowContrast } from '../support/contrast.js';
import { VIEWPORTS } from '../harness/environments.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const THEMES = readdirSync(here('../../public')).filter((f) => f.endsWith('.json') && f !== 'dummy_card_data.json')
  .map((f) => f.slice(0, -5)).sort();
const CARDS = Object.keys(JSON.parse(readFileSync(here('../../public/dummy_card_data.json'), 'utf8')))
  .map(Number).filter((i) => i > 0); // card 0 holds the raw {{placeholders}}
const KNOWN = JSON.parse(readFileSync(here('./known-issues.json'), 'utf8')).issues;

const isKnown = (f) => KNOWN.some((k) => k.theme === f.theme && k.check === f.check && (!k.element || k.element === f.element));
const where = (f) => `${f.viewport} card ${f.card} ${f.side}`;

for (const theme of THEMES) {
  test(theme, async ({ page }, testInfo) => {
    test.setTimeout(10 * 60 * 1000);
    const offline = await serveOffline(page);
    const findings = [];
    for (const env of ['ankidroid', 'desktop']) {
      for (const card of CARDS) {
        for (const side of ['front', 'back']) {
          await page.setViewportSize(VIEWPORTS[env][0]);
          const { failedRequests } = await openCard(page, { design: theme, card, side, env });
          for (const r of failedRequests) findings.push({ theme, env, card, side, viewport: '-', check: 'failed-request', severity: 'error', element: '-', text: '', detail: r });
          for (const viewport of VIEWPORTS[env]) {
            await page.setViewportSize(viewport);
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
            const phone = viewport.width < 600;
            const found = [...await page.evaluate(auditLayout, { phone }), ...await findLowContrast(page)];
            for (const f of found) findings.push({ theme, env, card, side, viewport: viewport.name, ...f });
          }
        }
      }
    }
    expect(offline.missingFonts).toEqual([]);

    // One line per distinct problem, with where it shows up.
    const groups = new Map();
    for (const f of findings) {
      const key = `${f.severity}|${f.check}|${f.element}|${f.detail.replace(/\d+(\.\d+)?/g, '#')}`;
      const g = groups.get(key) || { ...f, places: [] };
      g.places.push(where(f));
      groups.set(key, g);
    }
    const lines = [...groups.values()].map((g) =>
      `${g.severity === 'error' ? (isKnown(g) ? 'KNOWN' : 'ERROR') : 'warn '} ${g.check}: ${g.element} "${g.text}" — ${g.detail} [${g.places.length}×, e.g. ${g.places[0]}]`);
    await testInfo.attach('findings.json', { body: JSON.stringify(findings, null, 1), contentType: 'application/json' });
    if (lines.length) console.log(`\n${theme}\n  ${lines.join('\n  ')}`);

    const unexpected = [...groups.values()].filter((g) => g.severity === 'error' && !isKnown(g));
    expect(unexpected.map((g) => `${g.check}: ${g.element} — ${g.detail} (${g.places[0]})`),
      'layout errors (fix the design, or list in e2e/responsive/known-issues.json with a note)').toEqual([]);
  });
}
