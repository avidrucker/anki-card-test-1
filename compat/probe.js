// The Anki compatibility probe: a card template that tests, inside the engine
// that renders it, every CSS feature the built-in themes use, and reports what
// that engine does not support. Run it in Anki desktop, AnkiDroid, AnkiMobile.
//
// It can only test what an engine *parses* (CSS.supports, matchMedia, the
// CSSOM). A value that parses but has no effect, such as
// `background-attachment: fixed` on iOS, needs compat/valueRules.js instead.
import postcss from "postcss";

const DESCRIPTOR_AT_RULES = new Set(["font-face", "property", "page", "counter-style", "font-feature-values"]);

/** Pseudo-classes/elements in a selector, as standalone test selectors. */
function pseudoSelectors(selector) {
  const out = [];
  // :name, ::name, :name(args) with one level of nested parentheses
  for (const m of selector.matchAll(/::?[a-zA-Z-]+(?:\((?:[^()]|\([^()]*\))*\))?/g)) {
    out.push(`*${m[0]}`);
  }
  return out;
}

/**
 * Collect the features to probe from stylesheets.
 * @param {string[]} stylesheets
 */
export function collectFeatures(stylesheets) {
  const declarations = new Map(); // "prop: value" → [prop, value]
  const selectors = new Set();
  const media = new Set();
  const atRules = new Set();

  for (const css of stylesheets) {
    const root = postcss.parse(css);
    root.walkAtRules((at) => {
      atRules.add(at.name.toLowerCase());
      if (at.name.toLowerCase() === "media") media.add(at.params.trim());
    });
    root.walkRules((rule) => {
      if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
      for (const sel of rule.selectors) for (const p of pseudoSelectors(sel)) selectors.add(p);
    });
    root.walkDecls((decl) => {
      const inDescriptorBlock = decl.parent?.type === "atrule" && DESCRIPTOR_AT_RULES.has(decl.parent.name.toLowerCase());
      if (inDescriptorBlock || decl.prop.startsWith("--")) return;
      const prop = decl.prop.toLowerCase();
      // var() is resolved at computed-value time, so only the property can be tested.
      const value = /var\(/i.test(decl.value) ? "inherit" : decl.value.trim();
      declarations.set(`${prop}: ${value}`, [prop, value]);
    });
  }

  const sorted = (xs) => [...xs].sort();
  return {
    declarations: [...declarations.values()].sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1])),
    selectors: sorted(selectors),
    media: sorted(media),
    atRules: sorted(atRules),
  };
}

/** Sample rules used to see whether an engine parses an at-rule. */
const AT_RULE_SAMPLES = {
  media: "@media (min-width: 1px) { a { color: red } }",
  supports: "@supports (display: block) { a { color: red } }",
  keyframes: "@keyframes probe-k { from { opacity: 0 } to { opacity: 1 } }",
  "-webkit-keyframes": "@-webkit-keyframes probe-k { from { opacity: 0 } to { opacity: 1 } }",
  "font-face": "@font-face { font-family: probe-f; src: local(Arial) }",
  import: null, // only allowed at the top of a stylesheet; tested by the browser loading the card's CSS
  container: "@container (min-width: 1px) { a { color: red } }",
  layer: "@layer probe-l { a { color: red } }",
  property: "@property --probe-p { syntax: '<length>'; inherits: false; initial-value: 0px }",
  scope: "@scope (.a) { b { color: red } }",
  "starting-style": "@starting-style { a { opacity: 0 } }",
  "counter-style": "@counter-style probe-c { system: cyclic; symbols: '*'; }",
  page: "@page { margin: 1cm }",
};

/** Runs inside the card. Must stay self-contained (it is serialised into the template). */
function runProbe(features, version) {
  var supports = window.CSS && CSS.supports ? CSS.supports.bind(CSS) : null;
  var unsupported = { declarations: [], selectors: [], media: [], atRules: [] };
  var untested = [];

  features.declarations.forEach(function (d) {
    if (!supports) return untested.push(d[0] + ": " + d[1]);
    if (!supports(d[0], d[1])) unsupported.declarations.push(d[0] + ": " + d[1]);
  });

  var selectorFn = supports && supports("selector(*)");
  features.selectors.forEach(function (s) {
    var ok;
    if (selectorFn) ok = supports("selector(" + s + ")");
    else {
      try { document.querySelector(s); ok = true; } catch (e) { ok = s.indexOf("::") === -1 ? false : undefined; }
    }
    if (ok === undefined) untested.push(s);
    else if (!ok) unsupported.selectors.push(s.slice(1));
  });

  // An engine evaluates a media query it understands to true or false, so
  // exactly one of Q and "not Q" matches. A query it cannot parse, or one with
  // an unknown feature, makes both fail.
  var mediaSupported = function (query) {
    return query.split(/,(?![^(]*\))/).every(function (part) {
      var q = part.trim().replace(/^only\s+/i, "");
      var negated = /^not\s+/i.test(q) ? q.replace(/^not\s+/i, "")
        : q.charAt(0) === "(" ? "not all and " + q : "not " + q;
      return window.matchMedia(q).matches !== window.matchMedia(negated).matches;
    });
  };
  features.media.forEach(function (q) {
    if (!mediaSupported(q)) unsupported.media.push(q);
  });

  features.atRules.forEach(function (name) {
    var sample = features.atRuleSamples[name];
    if (sample === null) return;
    if (sample === undefined) return untested.push("@" + name);
    var style = document.createElement("style");
    style.textContent = sample;
    document.head.appendChild(style);
    var parsed = false;
    try { parsed = style.sheet.cssRules.length > 0; } catch (e) { /* unreadable */ }
    style.remove();
    if (!parsed) unsupported.atRules.push("@" + name);
  });

  // Vendor prefixes for other engines are expected to fail; a -webkit- property
  // is covered when the engine supports the standard property with that value.
  var otherEngine = [], covered = [];
  var isOtherEngine = function (x) { return /(^|:)-(moz|ms|o)-/.test(x.replace(/^\*/, "")); };
  unsupported.declarations = unsupported.declarations.filter(function (d) {
    var prop = d.slice(0, d.indexOf(": ")), value = d.slice(d.indexOf(": ") + 2);
    if (isOtherEngine(prop)) { otherEngine.push(d); return false; }
    if (prop.indexOf("-webkit-") === 0 && supports && supports(prop.slice(8), value)) { covered.push(d); return false; }
    return true;
  });
  unsupported.selectors = unsupported.selectors.filter(function (sel) {
    if (isOtherEngine(sel)) { otherEngine.push(sel); return false; }
    return true;
  });

  var total = features.declarations.length + features.selectors.length + features.media.length + features.atRules.length;
  var missing = unsupported.declarations.length + unsupported.selectors.length + unsupported.media.length + unsupported.atRules.length;
  var report = {
    probeVersion: version,
    userAgent: navigator.userAgent,
    htmlClass: document.documentElement.className,
    bodyClass: document.body.className,
    ankiDesktop: typeof window.pycmd === "function",
    ankiDroid: typeof window.AnkiDroidJS !== "undefined",
    tested: total,
    unsupportedCount: missing,
    unsupported: unsupported,
    otherEnginePrefixes: otherEngine,
    coveredByStandard: covered,
    untested: untested,
  };

  var el = document.getElementById("anki-probe");
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  var list = function (title, items) {
    return items.length ? "<h3>" + title + " (" + items.length + ")</h3><ul>" +
      items.map(function (i) { return "<li><code>" + esc(i) + "</code></li>"; }).join("") + "</ul>" : "";
  };
  el.innerHTML =
    "<h2>" + (missing ? missing + " of " + total + " features unsupported" : "All " + total + " features supported") + "</h2>" +
    "<p class=probe-ua>" + esc(report.userAgent) + "</p>" +
    list("Declarations", unsupported.declarations) + list("Selectors", unsupported.selectors) +
    list("Media queries", unsupported.media) + list("At-rules", unsupported.atRules) +
    list("Could not test", untested) +
    list("Other engines' prefixes (expected)", otherEngine) +
    list("-webkit- prefix unsupported, standard property works", covered) +
    "<h3>Full report</h3><textarea id=anki-probe-json readonly rows=8>" + esc(JSON.stringify(report, null, 1)) + "</textarea>";
  el.setAttribute("data-done", "true");
  return report;
}

export const PROBE_VERSION = 1;

export const PROBE_CSS = `.card { font-family: system-ui, sans-serif; font-size: 15px; text-align: left; color: #222; background: #fff; }
.nightMode.card, .night_mode .card { color: #eee; background: #222; }
#anki-probe h2 { font-size: 1.2em; margin: 0.5em 0; }
#anki-probe h3 { font-size: 1em; margin: 1em 0 0.3em; }
#anki-probe ul { margin: 0; padding-left: 1.2em; }
#anki-probe code { font-size: 0.85em; word-break: break-all; }
#anki-probe .probe-ua { font-size: 0.8em; opacity: 0.75; word-break: break-all; }
#anki-probe textarea { width: 100%; font-size: 0.75em; box-sizing: border-box; }`;

/**
 * Build the probe's templates for Anki's Basic note type (fields Front, Back).
 * @param {ReturnType<typeof collectFeatures>} features
 */
export function buildProbeTemplates(features) {
  const payload = JSON.stringify({ ...features, atRuleSamples: AT_RULE_SAMPLES }).replace(/</g, "\\u003c");
  const front = `{{Front}}
<div id="anki-probe">Running compatibility probe…</div>
<script>
(${runProbe.toString()})(${payload}, ${PROBE_VERSION});
</script>`;
  const back = `{{FrontSide}}`;
  return { front, back, css: PROBE_CSS };
}

/** A standalone page running the same probe, for testing it in any browser. */
export function buildProbePage(templates) {
  const body = templates.front.replace("{{Front}}", "<p>Anki compatibility probe (standalone page)</p>");
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Anki compatibility probe</title><style>${templates.css}</style></head>
<body class="card">${body}</body></html>`;
}
