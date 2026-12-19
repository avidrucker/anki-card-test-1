import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collectFeatures, buildProbeTemplates, buildProbePage } from '../compat/probe.js';

async function runProbe(page, html) {
  await page.setContent(html);
  await expect(page.locator('#anki-probe')).toHaveAttribute('data-done', 'true');
  return JSON.parse(await page.inputValue('#anki-probe-json'));
}

test('the probe flags what the engine lacks in every category, and nothing it supports', async ({ page }) => {
  const features = collectFeatures([`
    .ok { color: red; display: grid; }
    .ok:hover::before { content: ""; }
    @media (min-width: 1px) { .ok { color: blue; } }
    @media only screen and (max-width: 1px), (prefers-color-scheme: dark) { .ok { color: blue; } }
    @media not print { .ok { color: blue; } }
    @keyframes ok { from { opacity: 0; } }
    .x { probe-made-up-property: 1; color: probe-made-up-value; }
    .x:probe-made-up-pseudo { color: red; }
    @media (probe-made-up-feature: 1) { .x { color: red; } }
    .x { -moz-appearance: none; -webkit-backdrop-filter: blur(2px); }
  `]);
  // At-rules are tested from known samples; add one no engine has.
  features.atRules.push('probe-made-up-at-rule');
  const templates = buildProbeTemplates(features);
  const html = buildProbePage({
    ...templates,
    front: templates.front.replace('"atRuleSamples":{', '"atRuleSamples":{"probe-made-up-at-rule":"@probe-made-up-at-rule { a { color: red } }",'),
  });

  const r = await runProbe(page, html);

  expect(r.unsupported.declarations.sort()).toEqual(['color: probe-made-up-value', 'probe-made-up-property: 1']);
  expect(r.unsupported.selectors).toEqual([':probe-made-up-pseudo']);
  expect(r.unsupported.media).toEqual(['(probe-made-up-feature: 1)']);
  expect(r.unsupported.atRules).toEqual(['@probe-made-up-at-rule']);
  expect(r.otherEnginePrefixes).toEqual(['-moz-appearance: none']);
  expect(r.coveredByStandard).toEqual(['-webkit-backdrop-filter: blur(2px)']);
  expect(r.untested).toEqual([]);
});

test('the generated probe page runs and tests every collected feature', async ({ page }) => {
  const html = readFileSync(fileURLToPath(new URL('../compat/probe/probe.html', import.meta.url)), 'utf8');
  const r = await runProbe(page, html);
  const front = readFileSync(fileURLToPath(new URL('../compat/probe/front.html', import.meta.url)), 'utf8');
  const features = JSON.parse(front.match(/\)\((\{.*\}), \d+\);/s)[1]);
  const expected = features.declarations.length + features.selectors.length + features.media.length + features.atRules.length;
  expect(r.tested).toBe(expected);
  expect(r.untested).toEqual([]);
});
