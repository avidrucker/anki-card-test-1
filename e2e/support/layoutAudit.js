// Layout audit: runs inside a rendered card (pass to page.evaluate) and
// reports what a reader would see as broken at the current viewport size.
//
// Errors (a reader loses content or the page breaks):
//   page-scrolls-sideways  the page is wider than the screen
//   text-cut-off           text clipped by the screen edge or by a box with
//                          overflow: hidden/clip (unless it ends in an ellipsis)
//   text-covered           text hidden under an image or an opaque box
//   image-distorted        an image stretched out of its aspect ratio
//   image-broken           an image that failed to load
// Warnings (worth a look):
//   nested-scroll          text in a scroll box inside the page
//   text-overlaps-text     two pieces of text drawn over each other
//   text-on-texture        text under a box with a background image
//   small-text             text under 12px on a phone
//   small-tap-target       a control under 24×24px and too close to another
//                          one, on a phone (WCAG 2.5.8, with its spacing rule)
//   word-broken            a line break inside a word (Latin letters on both
//                          sides, no hyphen), e.g. from overflow-wrap
//   placeholder-cut-off    an input's placeholder wider than the input
// Contrast needs the rendered pixels: see contrast.js.
//
// Must stay self-contained: Playwright serialises it into the page.
export function auditLayout({ phone }) {
  const findings = [];
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const add = (check, severity, el, detail) => findings.push({ check, severity, element: describe(el), text: textSnippet(el), detail });

  function describe(el) {
    if (!el || el === document) return "document";
    const cls = [...(el.classList || [])].slice(0, 3).map((c) => "." + c).join("");
    return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + cls;
  }
  function textSnippet(el) {
    const t = (el && el.textContent || "").trim().replace(/\s+/g, " ");
    return t.length > 40 ? t.slice(0, 39) + "…" : t;
  }
  const isVisible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const clips = (v) => v !== "visible";
  const scrolls = (v) => v === "auto" || v === "scroll";
  // Offscreen helpers (e.g. left: -9999px), deliberately out of sight.
  function hiddenOnPurpose(el, rect) {
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if ((cs.position === "absolute" || cs.position === "fixed") &&
          (rect.right < -500 || rect.left > vw + 500 || rect.bottom < -500)) return true;
      if (cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clipPath === "inset(50%)") return true;
    }
    return false;
  }

  // Root: can the page scroll? Body overflow propagates to the viewport when
  // html's is visible.
  const htmlCs = getComputedStyle(document.documentElement);
  const bodyCs = getComputedStyle(document.body);
  const rootOverflowX = htmlCs.overflowX !== "visible" ? htmlCs.overflowX : bodyCs.overflowX;
  const rootOverflowY = htmlCs.overflowY !== "visible" ? htmlCs.overflowY : bodyCs.overflowY;
  const rootClipsX = rootOverflowX === "hidden" || rootOverflowX === "clip";
  const rootClipsY = rootOverflowY === "hidden" || rootOverflowY === "clip";
  const isRootBox = (a) => a === document.documentElement || a === document.body;

  /**
   * Region in which an element's content can be seen: the screen, and every
   * box with overflow other than visible from `from` upwards (an element
   * clips its own content too). Page coordinates (scrollY added).
   */
  function clipBox(from) {
    const box = { left: 0, right: vw, top: -Infinity, bottom: rootClipsY ? vh + window.scrollY : Infinity, scrollBox: null };
    for (let a = from; a; a = a.parentElement) {
      if (isRootBox(a)) continue; // handled as the viewport above
      const cs = getComputedStyle(a);
      const r = a.getBoundingClientRect();
      // Overflow clips to the padding box.
      const left = r.left + a.clientLeft, top = r.top + a.clientTop + window.scrollY;
      if (clips(cs.overflowX)) {
        if (scrolls(cs.overflowX)) box.scrollBox = box.scrollBox || a;
        else { box.left = Math.max(box.left, left); box.right = Math.min(box.right, left + a.clientWidth); }
      }
      if (clips(cs.overflowY)) {
        if (scrolls(cs.overflowY)) box.scrollBox = box.scrollBox || a;
        else { box.top = Math.max(box.top, top); box.bottom = Math.min(box.bottom, top + a.clientHeight); }
      }
      if (cs.position === "fixed") break;
    }
    return box;
  }

  // Text pieces: one entry per element with its own visible text, with the
  // boxes of the glyph runs.
  const textEls = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const byEl = new Map();
  for (let n; (n = walker.nextNode());) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || ["SCRIPT", "STYLE", "NOSCRIPT", "TITLE"].includes(el.tagName)) continue;
    if (!isVisible(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1)
      .map((r) => ({ left: r.left, right: r.right, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }));
    if (!rects.length) continue;
    if (!byEl.has(el)) { byEl.set(el, []); textEls.push(el); }
    byEl.get(el).push(...rects);
  }

  // 1. Page wider than the screen.
  const pageWidth = document.documentElement.scrollWidth;
  if (pageWidth > vw + 1 && !rootClipsX) {
    const culprits = [];
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.right <= vw + 1 || !isVisible(el) || hiddenOnPurpose(el, r)) continue;
      const box = clipBox(el.parentElement);
      if (box.right < r.right - 1 || box.scrollBox) continue; // clipped or scrollable: not the cause
      if (culprits.some((c) => c.contains(el))) continue;
      culprits.push(el);
    }
    add("page-scrolls-sideways", "error", culprits[0] || document.body,
      `page is ${pageWidth}px wide on a ${vw}px screen; widest: ${culprits.slice(0, 3).map(describe).join(", ") || "?"}`);
  }

  // 2. Text cut off, or in a nested scroll box.
  for (const el of textEls) {
    const rects = byEl.get(el);
    const first = el.getBoundingClientRect();
    if (hiddenOnPurpose(el, first)) continue;
    const box = clipBox(el);
    let total = 0, cut = 0;
    for (const r of rects) {
      const area = (r.right - r.left) * (r.bottom - r.top);
      const w = Math.max(0, Math.min(r.right, box.right) - Math.max(r.left, box.left));
      const h = Math.max(0, Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top));
      total += area; cut += area - w * h;
    }
    if (cut / total > 0.05) {
      let ellipsis = false;
      for (let a = el; a && !ellipsis; a = a.parentElement) ellipsis = getComputedStyle(a).textOverflow === "ellipsis";
      if (!ellipsis) add("text-cut-off", "error", el, `${Math.round(100 * cut / total)}% of the text is outside its visible area`);
    } else if (box.scrollBox && box.scrollBox !== document.body) {
      const s = box.scrollBox;
      if (s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1) {
        add("nested-scroll", "warning", el, `inside scroll box ${describe(s)}`);
      }
    }
  }
  // Report each scroll box once.
  const seenScroll = new Set();
  for (let i = findings.length - 1; i >= 0; i--) {
    if (findings[i].check !== "nested-scroll") continue;
    if (seenScroll.has(findings[i].detail)) findings.splice(i, 1); else seenScroll.add(findings[i].detail);
  }

  // 3. Text covered by something painted on top of it.
  const isTransparent = (cs) => /rgba\(.*,\s*0\)$|transparent/.test(cs.backgroundColor) || cs.backgroundColor === "rgba(0, 0, 0, 0)";
  for (const el of textEls) {
    const rects = byEl.get(el);
    const r = rects[0];
    const x = (r.left + r.right) / 2, yPage = (r.top + r.bottom) / 2;
    if (x < 0 || x >= vw) continue;
    window.scrollTo(0, Math.max(0, yPage - vh / 2));
    const y = yPage - window.scrollY;
    if (y < 0 || y >= vh) continue;
    const top = document.elementFromPoint(x, y);
    if (!top || top === el || el.contains(top) || top.contains(el)) continue;
    const cs = getComputedStyle(top);
    if (["IMG", "VIDEO", "CANVAS", "IFRAME"].includes(top.tagName) || (!isTransparent(cs) && parseFloat(cs.opacity) > 0.5)) {
      add("text-covered", "error", el, `covered by ${describe(top)}`);
    } else if (cs.backgroundImage !== "none") {
      add("text-on-texture", "warning", el, `under ${describe(top)}, which has a background image`);
    }
  }
  window.scrollTo(0, 0);

  // 4. Text drawn over other text.
  for (let i = 0; i < textEls.length; i++) {
    for (let j = i + 1; j < textEls.length; j++) {
      const a = textEls[i], b = textEls[j];
      if (a.contains(b) || b.contains(a)) continue;
      // The same text stacked on itself is a deliberate layering effect
      // (glows, shadows, glitch copies), not a collision.
      if (a.textContent.trim() === b.textContent.trim()) continue;
      let overlap = 0, smaller = Infinity;
      for (const ra of byEl.get(a)) for (const rb of byEl.get(b)) {
        const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (w > 0 && h > 0) overlap += w * h;
        smaller = Math.min(smaller, (ra.right - ra.left) * (ra.bottom - ra.top), (rb.right - rb.left) * (rb.bottom - rb.top));
      }
      if (overlap > 0.25 * smaller) add("text-overlaps-text", "warning", a, `overlaps ${describe(b)} "${textSnippet(b)}"`);
    }
  }

  // 5. Images.
  for (const img of document.images) {
    if (!isVisible(img) || hiddenOnPurpose(img, img.getBoundingClientRect())) continue;
    if (img.complete && img.naturalWidth === 0) { add("image-broken", "error", img, `could not load ${img.getAttribute("src")}`); continue; }
    const cs = getComputedStyle(img);
    if (cs.objectFit !== "fill" || !img.naturalWidth) continue;
    const w = img.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = img.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const ratio = (w / h) / (img.naturalWidth / img.naturalHeight);
    if (w > 0 && h > 0 && Math.abs(ratio - 1) > 0.03) {
      add("image-distorted", "error", img, `drawn ${Math.round(w)}×${Math.round(h)}, natural ${img.naturalWidth}×${img.naturalHeight} (${Math.round(Math.abs(ratio - 1) * 100)}% stretched)`);
    }
  }

  // 6. Words broken across lines.
  for (const el of textEls) {
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const t = node.textContent;
      const range = document.createRange();
      let prevTop = null;
      for (let i = 0; i < t.length; i++) {
        if (!/\S/.test(t[i])) { prevTop = null; continue; }
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getClientRects()[0];
        if (!r) continue;
        if (prevTop !== null && r.top > prevTop + 2 && /[A-Za-z]/.test(t[i - 1]) && /[A-Za-z]/.test(t[i])) {
          let start = i; while (start > 0 && /[A-Za-z]/.test(t[start - 1])) start--;
          let end = i; while (end < t.length && /[A-Za-z]/.test(t[end])) end++;
          add("word-broken", "warning", el, `"${t.slice(start, i)}|${t.slice(i, end)}" breaks across lines`);
          break;
        }
        prevTop = r.top;
      }
    }
  }

  // 7. Placeholders wider than their input.
  const canvas = document.createElement("canvas").getContext("2d");
  for (const input of document.querySelectorAll("input[placeholder], textarea[placeholder]")) {
    if (!input.placeholder || !isVisible(input)) continue;
    const cs = getComputedStyle(input, "::placeholder");
    canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const letter = parseFloat(cs.letterSpacing) || 0;
    const text = cs.textTransform === "uppercase" ? input.placeholder.toUpperCase() : input.placeholder;
    const needed = canvas.measureText(text).width + letter * text.length;
    const ics = getComputedStyle(input);
    const available = input.clientWidth - parseFloat(ics.paddingLeft) - parseFloat(ics.paddingRight);
    if (needed > available + 1) add("placeholder-cut-off", "warning", input, `"${input.placeholder}" needs ${Math.round(needed)}px, has ${Math.round(available)}px`);
  }

  // 8. Phone readability and touch.
  if (phone) {
    for (const el of textEls) {
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 12) add("small-text", "warning", el, `${size}px`);
    }
    // WCAG 2.5.8 Target Size (Minimum): at least 24×24, or spaced so that a
    // 24px circle centred on it does not touch another target or its circle.
    const targets = [...document.querySelectorAll("a[href], button, input, select, textarea, [onclick]")]
      .filter((el) => isVisible(el) && !hiddenOnPurpose(el, el.getBoundingClientRect()))
      .filter((el, _, all) => !all.some((o) => o !== el && o.contains(el))) // count nested controls once
      .map((el) => ({ el, r: el.getBoundingClientRect() }));
    const centre = (r) => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 });
    const distToRect = (p, r) => Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom));
    for (const t of targets) {
      if (t.r.width >= 24 && t.r.height >= 24) continue;
      const c = centre(t.r);
      const crowded = targets.some((o) => o !== t && (
        distToRect(c, o.r) < 12 || // circle touches the other target
        ((o.r.width < 24 || o.r.height < 24) && Math.hypot(c.x - centre(o.r).x, c.y - centre(o.r).y) < 24))); // or its circle
      if (crowded) add("small-tap-target", "warning", t.el, `${Math.round(t.r.width)}×${Math.round(t.r.height)}px, too close to another control`);
    }
  }

  return findings;
}
