// Text contrast against what is actually painted behind it. Backgrounds here
// are often photos, gradients and textures, so CSS colours are not enough:
// this samples the rendered pixels under each piece of text.
import { PNG } from 'pngjs';

/** WCAG relative luminance and contrast ratio. */
const lum = ([r, g, b]) => {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contrastRatio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** Runs in the page: text elements with the box of their first line and their colour. */
function textSamples() {
  const out = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || seen.has(el) || ['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = [...range.getClientRects()].find((x) => x.width > 2 && x.height > 2);
    if (!r || r.right < 0 || r.left > document.documentElement.clientWidth) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    const m = cs.color.match(/[\d.]+/g).map(Number);
    let opacity = 1;
    for (let a = el; a; a = a.parentElement) opacity *= parseFloat(getComputedStyle(a).opacity);
    const cls = [...el.classList].slice(0, 3).map((c) => '.' + c).join('');
    out.push({
      element: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls,
      text: n.textContent.trim().replace(/\s+/g, ' ').slice(0, 40),
      box: { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height },
      color: m.slice(0, 3), alpha: (m[3] ?? 1) * opacity,
      large: parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700),
      hasShadow: cs.textShadow !== 'none',
    });
  }
  return out;
}

/**
 * Text whose contrast with the pixels behind it is under WCAG AA (4.5:1, or
 * 3:1 for large text). The background is the most common colour in the text's
 * line box that differs from the text colour and covers at least 15% of it
 * (glyphs cover less of a line box than the background). If no colour
 * qualifies, the background is the text colour itself: unreadable.
 */
export async function findLowContrast(page) {
  const samples = await page.evaluate(textSamples);
  const png = PNG.sync.read(await page.screenshot({ fullPage: true, animations: 'disabled' }));
  const findings = [];
  for (const s of samples) {
    const x0 = Math.max(0, Math.floor(s.box.x)), y0 = Math.max(0, Math.floor(s.box.y));
    const x1 = Math.min(png.width, Math.ceil(s.box.x + s.box.w)), y1 = Math.min(png.height, Math.ceil(s.box.y + s.box.h));
    if (x1 - x0 < 2 || y1 - y0 < 2) continue;
    // Colour the glyphs are drawn in, blended over a mid-grey guess; refined below.
    const px = [];
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
      const i = (y * png.width + x) * 4;
      px.push([png.data[i], png.data[i + 1], png.data[i + 2]]);
    }
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const bins = new Map(); // colours quantised to 16 levels per channel
    for (const p of px) {
      const key = p.map((c) => c >> 4).join(',');
      const bin = bins.get(key) || { n: 0, sum: [0, 0, 0] };
      bin.n++; bin.sum = bin.sum.map((v, k) => v + p[k]);
      bins.set(key, bin);
    }
    const ranked = [...bins.values()].sort((a, b) => b.n - a.n).map((b) => ({ n: b.n, color: b.sum.map((v) => v / b.n) }));
    const bgBin = ranked.find((b) => b.n >= px.length * 0.15 && dist(b.color, s.color) > 30) || ranked[0];
    const bg = bgBin.color.map(Math.round);
    const fg = s.color.map((c, k) => Math.round(c * s.alpha + bg[k] * (1 - s.alpha)));
    const ratio = contrastRatio(fg, bg);
    const needed = s.large ? 3 : 4.5;
    if (ratio < needed) {
      findings.push({
        check: 'low-contrast', severity: 'warning', element: s.element, text: s.text,
        detail: `${ratio.toFixed(1)}:1 (needs ${needed}:1): text rgb(${fg}) on rgb(${bg})${s.hasShadow ? ', has text-shadow' : ''}`,
      });
    }
  }
  return findings;
}
