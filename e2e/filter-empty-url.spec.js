// Issue 36: what does `filter: url("")` do on hover, compared with `filter: none`?
//
// Two designs remove an SVG filter on hover with an empty filter reference:
//   8 Bit Console:        .image-wrapper { filter: url(#colorFilter) }   .image-wrapper:hover { filter: url("") }
//   Blackboard and Chalk: .chalk-filter  { filter: url(#chalkEffect) }   .chalk-filter-hide:hover { filter: url("") }
//
// For each design this renders a red-to-blue gradient box with the design's own filter <svg> and rules, and samples
// pixels. Arms:
//   control  - at rest, the filtered box differs from the unfiltered original (the filter really applies)
//   prove    - on hover, the design's url("") rule gives the original pixels back
//   compare  - on hover, `filter: none` gives the same pixels as url("")
//   red      - with the hover rule replaced by the resting filter, hover does NOT give the original pixels back,
//              so the "prove" assertion can fail
//
// Blackboard and Chalk's #chalkEffect changes no pixels as shipped (CON-5), so the arms above cannot run for it: a
// filter that does nothing cannot show that hover removes it. For that design this file instead records the CON-5
// finding, with a control proving the filter is live (operator="out" removes the text).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const CASES = [
  { design: '8 Bit Console', classes: 'image-wrapper', base: '.image-wrapper', hover: '.image-wrapper:hover', filterId: 'colorFilter', visible: true },
  { design: 'Blackboard and Chalk', classes: 'chalk-filter chalk-filter-hide', base: '.chalk-filter', hover: '.chalk-filter-hide:hover', filterId: 'chalkEffect', visible: false },
];

const load = (design) => JSON.parse(readFileSync(new URL(`../public/${design}.json`, import.meta.url), 'utf8'));

// The first <svg>…</svg> in the design's templates that defines the filter.
function filterSvg(d, id) {
  for (const html of [d.backHtml, d.frontHtml]) {
    for (const m of html.matchAll(/<svg[\s\S]*?<\/svg>/g)) if (m[0].includes(`id="${id}"`)) return m[0];
  }
  throw new Error(`no <svg> with filter #${id}`);
}

function page(c, svg, hoverValue) {
  return `<!DOCTYPE html><style>
    .box{width:120px;height:120px;background:linear-gradient(90deg,#ff0000,#00ff00 50%,#0000ff)}
    ${c.base}{filter:url(#${c.filterId})}
    ${c.hover}{filter:${hoverValue}}
    .off{position:absolute;left:-9999px}
  </style>
  <div class="box" id="orig"></div>
  <div class="box ${c.classes}" id="t"></div>
  <div class="off">${svg}</div>`;
}

async function pixels(pg, sel) {
  const png = await pg.locator(sel).screenshot();
  return png; // compared as whole images below
}

const sameImage = async (pg, a, b) => {
  // Compare via canvas: max per-channel difference over the whole box.
  return pg.evaluate(async ([a, b]) => {
    const load = (buf) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + buf; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height;
    const x = c.getContext('2d');
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data;
    x.clearRect(0, 0, c.width, c.height); x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
    let max = 0; for (let i = 0; i < da.length; i++) max = Math.max(max, Math.abs(da[i] - db[i]));
    return max;
  }, [a.toString('base64'), b.toString('base64')]);
};

for (const c of CASES) {
  test.describe(`${c.design}: filter url("") on hover`, () => {
    const d = load(c.design);
    const svg = filterSvg(d, c.filterId);

    test('the design still has the rules this test is about', () => {
      const css = d.cardCss.replace(/\s+/g, ' ');
      expect(css).toContain(`${c.base} { filter: url(#${c.filterId}); }`);
      expect(css).toContain(`${c.hover} { filter: url(""); }`);
    });

    if (c.visible) for (const [arm, hoverValue, expectOriginal] of [
      ['prove: url("") restores the original pixels', 'url("")', true],
      ['compare: filter none restores the original pixels', 'none', true],
      [`red: hover keeping url(#${c.filterId}) does not`, `url(#${c.filterId})`, false],
    ]) {
      test(arm, async ({ page: pg }) => {
        await pg.setContent(page(c, svg, hoverValue));
        const orig = await pixels(pg, '#orig');
        const rest = await pixels(pg, '#t');
        // Control: the filter applies at rest.
        expect(await sameImage(pg, orig, rest)).toBeGreaterThan(40);
        await pg.hover('#t');
        const hovered = await pixels(pg, '#t');
        const diff = await sameImage(pg, orig, hovered);
        if (expectOriginal) expect(diff).toBeLessThanOrEqual(3);
        else expect(diff).toBeGreaterThan(40);
      });
    }

    if (!c.visible) {
      // CON-5 finding, not a pass/fail rule for the design: if the design's filter is changed so it becomes visible,
      // this test fails, and CON-5 and this file must be updated together.
      test('finding (CON-5): the shipped filter changes no pixels on text; control: operator="out" does', async ({ page: pg }) => {
        const textPage = (s) => `<!DOCTYPE html><style>body{background:#3b383f}
          h1{font:700 72px sans-serif;color:#fff58a;margin:0;display:inline-block}
          .f{filter:url(#${c.filterId})} .off{position:absolute;left:-9999px}</style>
          <h1 id="orig">猫 Neko</h1><br><h1 class="f" id="t">猫 Neko</h1><div class="off">${s}</div>`;
        await pg.setContent(textPage(svg));
        expect(await sameImage(pg, await pixels(pg, '#orig'), await pixels(pg, '#t'))).toBeLessThanOrEqual(3);
        await pg.setContent(textPage(svg.replace('operator="in"', 'operator="out"')));
        expect(await sameImage(pg, await pixels(pg, '#orig'), await pixels(pg, '#t'))).toBeGreaterThan(40);
      });
    }

    test('url("") and none render the same on hover', async ({ page: pg }) => {
      await pg.setContent(page(c, svg, 'url("")'));
      await pg.hover('#t'); const a = await pixels(pg, '#t');
      await pg.setContent(page(c, svg, 'none'));
      await pg.hover('#t'); const b = await pixels(pg, '#t');
      expect(await sameImage(pg, a, b)).toBe(0);
    });

    test('url("") makes no network request (control: a real url() does)', async ({ page: pg }) => {
      // Served from a fake http origin so an empty URL could resolve to a real document URL, as in Anki's reviewer.
      const reqs = [];
      await pg.route('http://cards.test/**', (route) => {
        reqs.push(route.request().url());
        const u = new URL(route.request().url());
        if (u.pathname === '/empty.html') return route.fulfill({ contentType: 'text/html', body: page(c, svg, 'url("")') });
        if (u.pathname === '/control.html') return route.fulfill({ contentType: 'text/html', body: page(c, svg, 'url("probe.svg#f")') });
        return route.fulfill({ status: 404, body: '' });
      });
      await pg.goto('http://cards.test/empty.html');
      await pg.hover('#t');
      await pg.waitForTimeout(200);
      expect(reqs).toEqual(['http://cards.test/empty.html']);
      reqs.length = 0;
      await pg.goto('http://cards.test/control.html');
      await pg.hover('#t');
      await expect.poll(() => reqs).toContain('http://cards.test/probe.svg');
    });
  });
}
