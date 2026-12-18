// Making a rendered page settle into one repeatable frame.

/**
 * Runs in the page (pass to page/frame.evaluate). Waits for fonts and images,
 * then freezes all motion so every load renders the same frame:
 * - CSS and Web Animations: finish finite ones, cancel infinite ones
 *   (Playwright's own rule for screenshots, but applied before paint);
 * - SVG <animate> (SMIL), which Playwright does not stop: pause at time 0.
 * Ends after two painted frames.
 */
export async function settleAndFreeze() {
  await document.fonts.ready;
  await Promise.all([...document.images].map((img) =>
    img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
  for (const a of document.getAnimations()) {
    if (a.effect?.getComputedTiming().iterations === Infinity) a.cancel(); else a.finish();
  }
  for (const svg of document.querySelectorAll('svg')) {
    svg.pauseAnimations?.();
    svg.setCurrentTime?.(0);
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}
