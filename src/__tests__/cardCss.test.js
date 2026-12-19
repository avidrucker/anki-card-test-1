import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { splitLeadingImports, stripBundledImports } from "../preview/cardCss";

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

describe("splitLeadingImports", () => {
  it("moves leading comments, @charset and @imports out, keeping their order", () => {
    const css = '/* theme */\n@charset "utf-8";\n@import url("a.css");\n@import "b.css" screen;\n.card { color: red }';
    expect(splitLeadingImports(css)).toEqual({
      imports: '/* theme */\n@charset "utf-8";\n@import url("a.css");\n@import "b.css" screen;',
      rest: "\n.card { color: red }",
    });
  });

  it("control: CSS without imports is left whole", () => {
    expect(splitLeadingImports(".card { color: red }")).toEqual({ imports: "", rest: ".card { color: red }" });
  });

  it("leaves an @import after other rules in rest (browsers ignore it there too)", () => {
    const css = '.a{}\n@import url("late.css");';
    expect(splitLeadingImports(css)).toEqual({ imports: "", rest: css });
  });

  it("is not fooled by a semicolon inside the URL", () => {
    const css = '@import url("https://fonts.googleapis.com/css2?family=A:wght@400;700&display=swap");\n.b{}';
    expect(splitLeadingImports(css).imports).toBe('@import url("https://fonts.googleapis.com/css2?family=A:wght@400;700&display=swap");');
  });

  it("joining the parts gives back the original CSS", () => {
    for (const name of ["Halftone Comics", "Index Card", "8 Bit Console"]) {
      const css = JSON.parse(readFileSync(`public/${name}.json`, "utf8")).cardCss;
      const { imports, rest } = splitLeadingImports(css);
      expect(imports + rest).toBe(css);
    }
  });
});
