// Helpers for the interaction tests (issue #35). All run in the card harness
// (e2e/harness/card.html) and drive real input through Playwright's mouse and
// keyboard, so :hover, :active and :focus are applied by the browser itself.

/** Interaction pseudo-classes whose rules the red arm removes. */
export const INTERACTION_PSEUDOS = /:(hover|active|focus|focus-visible|focus-within)\b/;

/** Properties compared before and after an interaction. */
export const WATCHED = [
  'transform', 'scale', 'filter', 'opacity', 'mix-blend-mode', 'visibility', 'display',
  'color', 'background-color', 'background-image', 'box-shadow', 'text-shadow',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'outline-style', 'outline-color', 'outline-width', 'font-weight', 'font-family', 'content',
];

/**
 * Runs in the page. Computed values of WATCHED for every element inside #qa and
 * its ::before/::after. The browser's own focus ring (outline-style: auto) is
 * recorded as "ua-ring", so a ring the design did not ask for is not counted
 * as a design change.
 */
export function snapshotInPage(watched) {
  const out = {};
  const els = [...document.querySelectorAll('#qa, #qa *')];
  els.forEach((el, i) => {
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
      const ring = cs.outlineStyle === 'auto';
      for (const p of watched) {
        let v = cs.getPropertyValue(p);
        if (ring && p.startsWith('outline')) v = 'ua-ring';
        out[`${i}${pseudo ?? ''} ${p}`] = v;
      }
    }
  });
  return out;
}

export async function snapshot(page) {
  await finishTransitions(page);
  return page.evaluate(snapshotInPage, WATCHED);
}

/**
 * Keys whose values differ between two snapshots. A switch to the browser's own
 * focus ring ("ua-ring") is not counted: the design did not ask for it.
 */
export function changed(a, b) {
  return Object.keys(b).filter((k) => a[k] !== b[k] && b[k] !== 'ua-ring');
}

/** Finish running CSS transitions so the end state is measured, without fixed sleeps. */
export async function finishTransitions(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => {
    for (const a of document.getAnimations()) {
      if (a instanceof window.CSSTransition) a.finish();
    }
    requestAnimationFrame(() => resolve());
  })));
}

/**
 * Red arm: delete rules from the design's CSS (#card-css). With no argument,
 * every rule whose selector uses an interaction pseudo-class; with a selector,
 * only rules whose selectorText equals it. Returns how many rules were removed.
 */
export async function removeRules(page, selectorText = null) {
  return page.evaluate(([sel, pseudos]) => {
    const re = new RegExp(pseudos);
    let n = 0;
    const walk = (parent) => {
      const list = parent.cssRules;
      for (let i = list.length - 1; i >= 0; i--) {
        const r = list[i];
        if (r.selectorText !== undefined) {
          if (sel === null ? re.test(r.selectorText) : r.selectorText === sel) { parent.deleteRule(i); n++; }
        } else if (r.cssRules) walk(r);
      }
    };
    walk(document.getElementById('card-css').sheet);
    return n;
  }, [selectorText, INTERACTION_PSEUDOS.source]);
}

/** Center of the first visible element matching `selector` inside #qa, or null. */
export async function centerOf(page, selector) {
  return page.evaluate((sel) => {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none') {
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const s = el.getBoundingClientRect();
        return { x: s.left + s.width / 2, y: s.top + s.height / 2 };
      }
    }
    return null;
  }, selector);
}

/** Move the mouse away from the card, to a corner no design puts content in. */
export async function mouseAway(page) {
  await page.mouse.move(1, 1);
}
