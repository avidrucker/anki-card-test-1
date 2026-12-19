import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { splitLeadingImports, localizeBundledImports } from "../preview/cardCss";

const LOCAL = { "unpkg.com/tachyons": "http://localhost/app/assets/tachyons.min-1a2b.css" };

describe("localizeBundledImports", () => {
  it("points the Tachyons CDN @import (url() form) at the local copy", () => {
    const css = '@import url("https://unpkg.com/tachyons@4.12.0/css/tachyons.min.css");\n.a{}';
    expect(localizeBundledImports(css, LOCAL)).toBe('@import url("http://localhost/app/assets/tachyons.min-1a2b.css");\n.a{}');
  });

  it("handles the bare string form and keeps media queries", () => {
    expect(localizeBundledImports('@import "https://unpkg.com/tachyons/css/tachyons.min.css" screen;.a{}', LOCAL))
      .toBe('@import url("http://localhost/app/assets/tachyons.min-1a2b.css") screen;.a{}');
  });

  it("keeps other @imports, e.g. Google Fonts", () => {
    const css = '@import url("https://fonts.googleapis.com/css2?family=Cinzel&display=swap");';
    expect(localizeBundledImports(css, LOCAL)).toBe(css);
  });

  it("control: CSS that does not import Tachyons gets no Tachyons", () => {
    const css = "@media (min-width: 1px) { .a { content: \"}\"; } }";
    expect(localizeBundledImports(css, LOCAL)).toBe(css);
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
