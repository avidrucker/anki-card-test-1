import { describe, it, expect } from "vitest";
import { stripBundledImports } from "../preview/cardCss";

describe("stripBundledImports", () => {
  it("removes the Tachyons CDN @import (url() form)", () => {
    const css = '@import url("https://unpkg.com/tachyons@4.12.0/css/tachyons.min.css");\n.a{}';
    expect(stripBundledImports(css)).toBe("\n.a{}");
  });

  it("removes the Tachyons CDN @import (bare string form)", () => {
    expect(stripBundledImports('@import "https://unpkg.com/tachyons/css/tachyons.min.css";.a{}')).toBe(".a{}");
  });

  it("keeps other @imports, e.g. Google Fonts", () => {
    const css = '@import url("https://fonts.googleapis.com/css2?family=Cinzel&display=swap");';
    expect(stripBundledImports(css)).toBe(css);
  });

  it("leaves CSS without @imports unchanged", () => {
    const css = "@media (min-width: 1px) { .a { content: \"}\"; } }";
    expect(stripBundledImports(css)).toBe(css);
  });
});
