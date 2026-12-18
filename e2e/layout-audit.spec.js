// The layout audit must flag each kind of breakage (prove) and stay quiet on
// the same layout done right (control). Each case is a tiny design served in
// place of a theme file.
import { test, expect } from '@playwright/test';
import { openCard } from './helpers.js';
import { serveOffline } from './support/offline.js';
import { auditLayout } from './support/layoutAudit.js';
import { findLowContrast } from './support/contrast.js';

const LONG = 'Several ordinary words that keep going and going along the line';
const IMG = 'crab_l.jpg'; // a real file in public/

async function audit(page, html, css, { phone = true } = {}) {
  await render(page, html, css, phone);
  return [...await page.evaluate(auditLayout, { phone }), ...await findLowContrast(page)];
}

async function render(page, html, css, phone) {
  const name = `Audit Case ${Math.random().toString(36).slice(2)}`;
  await page.route(`**/${encodeURIComponent(name)}.json`, (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ designName: name, frontHtml: `<div>{{term}}</div>${html}`, backHtml: `<div>{{term}}</div>${html}`, cardCss: css }),
  }));
  await page.setViewportSize(phone ? { width: 412, height: 915 } : { width: 1280, height: 800 });
  await serveOffline(page);
  await openCard(page, { design: name, side: 'back', env: phone ? 'ankidroid' : 'desktop' });
}
const checks = (findings) => [...new Set(findings.map((f) => f.check))].sort();

const CASES = [
  {
    check: 'low-contrast',
    name: 'dark text on a dark background',
    prove: ['<p class="p">Hard to read</p>', '.card { background: #101830; } .p { color: #222; }'],
    control: ['<p class="p">Hard to read</p>', '.card { background: #101830; color: #eee; } .p { color: #eee; }'],
  },
  {
    check: 'low-contrast',
    name: 'measured against the picture behind the text',
    prove: ['<p class="p">Over a photo</p>', `.p { background: url(${IMG}) center/cover; color: #2a2a2a; font-size: 14px; }`],
    control: ['<p class="p">Over a photo</p>', `.p { background: linear-gradient(rgba(0,0,0,.7), rgba(0,0,0,.7)), url(${IMG}) center/cover; color: #fff; font-size: 14px; }`],
  },
  {
    check: 'word-broken',
    prove: ['<p class="p">What does this mean?</p>', '.p { width: 60px; letter-spacing: 0.5em; overflow-wrap: anywhere; }'],
    control: ['<p class="p">What does this mean?</p>', '.p { width: 60px; letter-spacing: 0; overflow-wrap: anywhere; }'],
  },
  {
    check: 'placeholder-cut-off',
    prove: ['<input class="i" placeholder="Type your answer here">', '.i { width: 100px; font-size: 16px; }'],
    control: ['<input class="i" placeholder="Type your answer here">', '.i { width: 300px; font-size: 16px; }'],
  },
  {
    check: 'page-scrolls-sideways',
    prove: ['<div class="wide">wide</div>', '.wide { width: 2000px; }'],
    control: ['<div class="wide">wide</div>', '.wide { width: 2000px; max-width: 100%; }'],
  },
  {
    check: 'text-cut-off',
    name: 'by a narrow overflow:hidden box',
    prove: [`<div class="box">${LONG}</div>`, '.box { width: 80px; overflow: hidden; white-space: nowrap; }'],
    control: [`<div class="box">${LONG}</div>`, '.box { width: 80px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }'],
  },
  {
    check: 'text-cut-off',
    name: 'by a short overflow:hidden box',
    prove: [`<div class="box">${LONG} ${LONG}</div>`, '.box { width: 120px; height: 20px; overflow: hidden; }'],
    control: [`<div class="box">${LONG} ${LONG}</div>`, '.box { width: 120px; min-height: 20px; overflow: hidden; }'],
  },
  {
    check: 'text-cut-off',
    name: 'by the screen edge',
    prove: ['<p class="p">Text pushed off the left edge</p>', 'body { overflow-x: hidden; } .p { margin-left: -120px; }'],
    control: ['<p class="p">Text pushed off the left edge</p>', 'body { overflow-x: hidden; } .p { margin-left: 0; }'],
  },
  {
    check: 'text-covered',
    also: ['low-contrast'], // covered text is also unreadable against what covers it
    prove: [`<div class="wrap"><p class="t">Tags line</p><img class="i" src="${IMG}"></div>`,
      // AnkiDroid's own `.chrome img { max-height: 90% }` outranks `.i`, so
      // `.wrap .i` is needed to keep the image from being squashed.
      '.wrap { position: relative; } .wrap .i { position: absolute; top: 0; left: 0; width: 300px; max-height: none; }'],
    control: [`<div class="wrap"><p class="t">Tags line</p><img class="i" src="${IMG}"></div>`,
      '.wrap { position: relative; } .t { position: relative; z-index: 1; background: #fff; } .wrap .i { position: absolute; top: 0; left: 0; width: 300px; max-height: none; }'],
  },
  {
    check: 'image-distorted',
    prove: [`<img class="i" src="${IMG}">`, '.i { width: 300px; height: 100px; }'],
    control: [`<img class="i" src="${IMG}">`, '.i { width: 300px; height: 100px; object-fit: cover; }'],
  },
  {
    check: 'nested-scroll',
    prove: [`<div class="box">${LONG} ${LONG} ${LONG}</div>`, '.box { height: 30px; overflow: auto; }'],
    control: [`<div class="box">${LONG} ${LONG} ${LONG}</div>`, '.box { max-height: 400px; overflow: auto; }'],
  },
  {
    check: 'text-overlaps-text',
    name: 'identical text stacked as an effect is allowed',
    prove: ['<div class="w"><span class="a">Label</span><span class="b">Other</span></div>',
      '.w { position: relative; height: 40px; } .a, .b { position: absolute; top: 0; left: 0; }'],
    control: ['<div class="w"><span class="a">Label</span><span class="b">Label</span></div>',
      '.w { position: relative; height: 40px; } .a, .b { position: absolute; top: 0; left: 0; }'],
  },
  {
    check: 'text-overlaps-text',
    prove: ['<div class="w"><span class="a">First label</span><span class="b">Second label</span></div>',
      '.w { position: relative; height: 40px; } .a, .b { position: absolute; top: 0; left: 0; }'],
    control: ['<div class="w"><span class="a">First label</span><span class="b">Second label</span></div>',
      '.w { position: relative; height: 40px; } .a, .b { position: absolute; top: 0; left: 0; } .b { top: 20px; }'],
  },
  {
    check: 'small-text',
    prove: ['<p class="p">fine print</p>', '.p { font-size: 9px; }'],
    control: ['<p class="p">fine print</p>', '.p { font-size: 14px; }'],
  },
  {
    check: 'small-tap-target',
    name: 'two small controls side by side',
    prove: ['<button class="b">x</button><button class="b">y</button>', '.b { width: 16px; height: 16px; padding: 0; margin: 0 2px; }'],
    control: ['<button class="b">x</button><button class="b">y</button>', '.b { width: 44px; height: 44px; padding: 0; margin: 0 2px; }'],
  },
  {
    check: 'small-tap-target',
    name: 'a small control spaced apart is allowed (WCAG spacing exception)',
    prove: ['<button class="b">x</button><button class="b">y</button>', '.b { display: block; width: 16px; height: 16px; padding: 0; margin: 2px 0; }'],
    control: ['<button class="b">x</button><button class="b">y</button>', '.b { display: block; width: 16px; height: 16px; padding: 0; margin: 30px 0; }'],
  },
];

test.describe('layout audit', () => {
  for (const c of CASES) {
    test(`flags ${c.check}${c.name ? ` (${c.name})` : ''}, and not the fixed layout`, async ({ page }) => {
      const proved = await audit(page, ...c.prove);
      if (process.env.DEBUG_AUDIT) console.log('PROVE', JSON.stringify(proved));
      expect(checks(proved)).toEqual([c.check, ...(c.also || [])].sort());
      const control = await audit(page, ...c.control);
      if (process.env.DEBUG_AUDIT) console.log('CONTROL', JSON.stringify(control));
      expect(checks(control)).toEqual([]);
    });
  }

  test('flags an image that fails to load', async ({ page }) => {
    expect(checks(await audit(page, '<img src="no-such-file.jpg" width="50" height="50" alt="">', ''))).toContain('image-broken');
  });

  test('ignores text hidden offscreen on purpose', async ({ page }) => {
    expect(checks(await audit(page, '<p class="sr">for screen readers</p>', '.sr { position: absolute; left: -9999px; }'))).toEqual([]);
  });

  test('phone-only checks are skipped on desktop', async ({ page }) => {
    expect(checks(await audit(page, '<p class="p">fine print</p>', '.p { font-size: 9px; }', { phone: false }))).toEqual([]);
  });
});
