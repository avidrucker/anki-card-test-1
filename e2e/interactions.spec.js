// Issue #35: deterministic interaction tests for every built-in design.
//
// Layer 1 (this file + interactions/widgets.js): for each design and each shared
// widget, real input (mouse hover, mouse press, click to focus, click a hint)
// must change the computed style of something in the card. A design that has no
// such widget, or no style for that interaction, must be listed in
// interactions/expectations.js with a reason; the test then checks that it is
// really absent or unchanged, so the list cannot go stale silently.
//
// Red arm, for every change found: remove the design's interaction rules
// (every rule with :hover/:active/:focus…), or for hints the click handler's effect,
// and the same check must find no change.
//
// Layer 2 (interactions/designChecks.js): a few checks per design, each naming
// the rule it relies on; red arm removes that one rule.
//
// Set INTERACTIONS_RECORD=1 to print measured results instead of asserting
// (used to write expectations.js; review every entry by hand).
import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { openCard } from './helpers.js';
import { serveOffline } from './support/offline.js';
import { snapshot, changed, removeRules, centerOf, mouseAway, finishTransitions } from './support/interact.js';
import { WIDGETS } from './interactions/widgets.js';
import { EXPECTED_NONE } from './interactions/expectations.js';
import { DESIGN_CHECKS } from './interactions/designChecks.js';

const RECORD = !!process.env.INTERACTIONS_RECORD;
const DESIGNS = readdirSync(new URL('../public/', import.meta.url))
  .filter((f) => f.endsWith('.json') && f !== 'dummy_card_data.json')
  .map((f) => f.slice(0, -5))
  .sort();

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 1280, height: 800 } });

/** Mark the visible element holding the {{term}} text (card 1: 猫) with data-term. */
async function markTerm(page) {
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('#qa *')].filter((e) =>
      e.textContent.trim() === '猫' && ![...e.children].some((c) => c.textContent.trim() === '猫'));
    const visible = els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    visible?.setAttribute('data-term', '');
  });
}

/** Mark each hint link with the id of the element its onclick shows. */
async function markHints(page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('#qa [onclick*="style.display"]')) {
      const id = el.getAttribute('onclick').match(/getElementById\(['"]([^'"]+)['"]\)/)?.[1];
      if (id) el.setAttribute('data-hint-target', id);
    }
  });
}

// A many-coloured stand-in for the note's picture, for checks that count colours
// (the shared offline fixture image has only two colours).
const PHOTO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">
  <defs><linearGradient id="h"><stop offset="0" stop-color="#f00"/><stop offset=".33" stop-color="#0f0"/>
  <stop offset=".66" stop-color="#00f"/><stop offset="1" stop-color="#ff0"/></linearGradient>
  <linearGradient id="v" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>
  <stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs>
  <rect width="320" height="320" fill="url(#h)"/><rect width="320" height="320" fill="url(#v)"/></svg>`;

async function open(page, design, side, { photo = false } = {}) {
  await serveOffline(page);
  if (photo) await page.route('https://bit.ly/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: PHOTO_SVG }));
  await openCard(page, { design, side, env: 'desktop' });
  await markTerm(page);
  await markHints(page);
}

/**
 * Perform one widget's interaction. Returns 'absent' if the widget is not in the
 * card, otherwise the list of changed snapshot keys.
 */
async function measure(page, widget) {
  const { find, action } = WIDGETS[widget];
  const at = await centerOf(page, find);
  if (!at) return 'absent';
  await mouseAway(page);
  if (action === 'hover') {
    const rest = await snapshot(page);
    await page.mouse.move(at.x, at.y);
    const after = await snapshot(page);
    await mouseAway(page);
    return changed(rest, after);
  }
  if (action === 'press') {
    await page.mouse.move(at.x, at.y);
    const hovered = await snapshot(page);
    await page.mouse.down();
    const pressed = await snapshot(page);
    await mouseAway(page); // release away from the button, so no click fires
    await page.mouse.up();
    return changed(hovered, pressed);
  }
  if (action === 'focus') {
    const rest = await snapshot(page);
    await page.mouse.click(at.x, at.y);
    const after = await snapshot(page);
    await page.evaluate(() => document.activeElement?.blur());
    return changed(rest, after);
  }
  if (action === 'hint') {
    const targetId = await page.evaluate((sel) =>
      [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0)?.dataset.hintTarget ?? null, find);
    if (!targetId) return 'absent';
    const shown = () => page.evaluate((id) => getComputedStyle(document.getElementById(id)).display !== 'none', targetId);
    if (await shown()) return ['hint target visible before the click'];
    const rest = await snapshot(page);
    await page.mouse.click(at.x, at.y);
    const after = await snapshot(page);
    return (await shown()) ? changed(rest, after) : [];
  }
  throw new Error(`unknown action ${action}`);
}

for (const design of DESIGNS) {
  test(`${design}: shared widgets respond to input (layer 1)`, async ({ page }) => {
    const results = {};
    for (const side of ['front', 'back']) {
      const widgets = Object.keys(WIDGETS).filter((w) => WIDGETS[w].sides.includes(side));
      await open(page, design, side);
      for (const w of widgets) results[`${side}/${w}`] = await measure(page, w);

      // Red arm: reload, remove the interaction rules and hint handlers, measure again.
      await open(page, design, side);
      await removeRules(page);
      // Hint handlers do nothing (and still stop the link's navigation, as the real handler does).
      await page.evaluate(() => document.querySelectorAll('[data-hint-target]').forEach((e) => e.setAttribute('onclick', 'return false;')));
      for (const w of widgets) {
        const green = results[`${side}/${w}`];
        if (Array.isArray(green) && green.length) results[`${side}/${w} (red)`] = await measure(page, w);
      }
    }

    if (RECORD) {
      const summary = Object.fromEntries(Object.entries(results).map(([k, v]) =>
        [k, v === 'absent' ? 'absent' : v.length ? `changes (${v.length})` : 'no change']));
      console.log(`RECORD ${JSON.stringify({ design, summary })}`);
      return;
    }

    const none = EXPECTED_NONE[design] ?? {};
    for (const [key, green] of Object.entries(results)) {
      if (key.endsWith('(red)')) continue;
      const listed = none[key];
      if (listed) {
        // Listed as absent or unstyled: it must really be so.
        expect.soft(green === 'absent' || green.length === 0, `${key} is listed (${listed.reason}) but changes`).toBe(true);
        expect.soft(listed.kind === 'absent' ? green === 'absent' : green !== 'absent', `${key}: listed as ${listed.kind}, measured ${green === 'absent' ? 'absent' : 'present'}`).toBe(true);
      } else {
        expect.soft(green, `${key}: widget not found and not listed`).not.toBe('absent');
        expect.soft(Array.isArray(green) && green.length > 0, `${key}: no style change and not listed`).toBe(true);
        const red = results[`${key} (red)`];
        if (red !== undefined) expect.soft(red, `${key}: red arm still changes, so the check does not depend on the design's rules`).toEqual([]);
      }
    }
    // Every listed entry must refer to a real check of this design.
    for (const key of Object.keys(none)) expect.soft(Object.keys(results), `stale entry ${key}`).toContain(key);
  });
}

/** Layer 2: perform a check's action and read its value (see designChecks.js). */
async function measureCheck(page, c) {
  if (c.kind === 'palette') {
    const at = await centerOf(page, c.on);
    await mouseAway(page);
    const count = async () => {
      await finishTransitions(page);
      const png = await page.locator(c.target).first().screenshot();
      return page.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, cv.width, cv.height).data; const set = new Set();
        for (let i = 0; i < d.length; i += 4) set.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        return set.size;
      }, png.toString('base64'));
    };
    const rest = await count();
    await page.mouse.move(at.x, at.y);
    const hover = await count();
    await mouseAway(page);
    return { restIsPalette: rest <= 8, hoverIsPhoto: hover > 100 };
  }
  if (c.action !== 'none') {
    const at = await centerOf(page, c.on);
    if (!at) return `no visible element for ${c.on}`;
    await mouseAway(page);
    await page.mouse.move(at.x, at.y);
    if (c.action === 'focus') await page.mouse.click(at.x, at.y);
    if (c.action === 'press') await page.mouse.down();
  }
  await finishTransitions(page);
  const value = await page.evaluate(([sel, pseudo, prop]) => {
    const el = document.querySelector(sel);
    return el ? getComputedStyle(el, pseudo ?? null).getPropertyValue(prop) : `no element for ${sel}`;
  }, [c.target, c.pseudo, c.prop]);
  if (c.action === 'press') { await mouseAway(page); await page.mouse.up(); }
  return value;
}

for (const design of DESIGNS) {
  test(`${design}: design-specific checks (layer 2)`, async ({ page }) => {
    const checks = DESIGN_CHECKS[design] ?? [];
    if (RECORD) return;
    expect(checks.length, 'each design needs at least two layer 2 checks').toBeGreaterThanOrEqual(2);
    for (const c of checks) {
      for (const arm of ['green', 'red']) {
        await open(page, design, c.side, { photo: c.kind === 'palette' });
        if (arm === 'red') expect(await removeRules(page, c.rule), `rule "${c.rule}" not found`).toBeGreaterThan(0);
        const value = await measureCheck(page, c);
        if (arm === 'green') expect.soft(value, `${c.name} (green)`).toEqual(c.expect);
        else expect.soft(value, `${c.name} (red: without "${c.rule}")`).not.toEqual(c.expect);
      }
    }
  });
}
