// Which font files the browser actually used to draw an element's text, as
// Chrome reports it (DevTools Protocol CSS.getPlatformFontsForNode). Unlike
// computed styles, this shows which family in a font-family list won.

/**
 * Mark the first element whose own text is drawn in `family` (by computed
 * font-family, first entry) and report the fonts used for it.
 * @returns {Promise<{ text: string, fonts: { familyName: string, isCustomFont: boolean, glyphCount: number }[] }>}
 */
export async function platformFontsForFamily(page, family) {
  const text = await page.evaluate((fam) => {
    const first = (el) => getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/"/g, '');
    for (const el of document.querySelectorAll('body *')) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      if (/[A-Za-z]{3}/.test(own) && first(el) === fam && el.getClientRects().length) {
        el.setAttribute('data-font-probe', '');
        return own;
      }
    }
    return null;
  }, family);
  if (!text) throw new Error(`no visible text in ${family}`);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-font-probe]' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  return { text, fonts };
}
