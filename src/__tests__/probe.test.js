import { describe, it, expect } from "vitest";
import { collectFeatures, buildProbeTemplates } from "../../compat/probe.js";

describe("collectFeatures", () => {
  const css = `
    :root { --accent: red; }
    @import url("https://example.com/x.css");
    @font-face { font-family: X; src: url(x.woff); font-display: swap; }
    .a:hover::before, .b:has(> img) { color: var(--accent); text-wrap: balance !important; }
    @media (prefers-color-scheme: dark) { .a { color: white; } }
    @keyframes spin { from { transform: rotate(0deg); } 50% { opacity: .5; } }
  `;
  const f = collectFeatures([css]);
  const decls = f.declarations.map(([p, v]) => `${p}: ${v}`);

  it("collects declarations, with !important dropped", () => {
    expect(decls).toContain("text-wrap: balance");
    expect(decls).toContain("transform: rotate(0deg)");
  });

  it("tests only the property when the value uses var()", () => {
    expect(decls).toContain("color: inherit");
    expect(decls).not.toContain("color: var(--accent)");
  });

  it("skips custom properties and @font-face descriptors", () => {
    expect(decls.some((d) => d.startsWith("--"))).toBe(false);
    expect(decls.some((d) => d.startsWith("src") || d.startsWith("font-display"))).toBe(false);
  });

  it("collects pseudo-classes and pseudo-elements, but not keyframe selectors", () => {
    expect(f.selectors).toEqual(["*::before", "*:has(> img)", "*:hover", "*:root"]);
  });

  it("collects media queries and at-rule names", () => {
    expect(f.media).toEqual(["(prefers-color-scheme: dark)"]);
    expect(f.atRules).toEqual(["font-face", "import", "keyframes", "media"]);
  });

  it("dedupes across stylesheets", () => {
    const twice = collectFeatures([".a{color:red}", ".b{color:red}"]);
    expect(twice.declarations).toEqual([["color", "red"]]);
  });
});

describe("buildProbeTemplates", () => {
  it("references a field (so Anki does not treat the front as blank) and shows the front on the back", () => {
    const t = buildProbeTemplates(collectFeatures([".a{color:red}"]));
    expect(t.front).toMatch(/^\{\{Front\}\}/);
    expect(t.back).toBe("{{FrontSide}}");
  });

  it("cannot be broken out of its <script> by CSS text", () => {
    const t = buildProbeTemplates(collectFeatures(['.a::after{content:"</script><b>x"}']));
    expect(t.front.match(/<\/script>/g)).toHaveLength(1);
  });
});
