// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { readDesignFile, writeDesignFile } from "../designer/designFile";

const design = { name: "Mine", frontHtml: "<p>{{term}}</p>", backHtml: "{{FrontSide}}", cardCss: ".card{}" };

describe("design files", () => {
  it("round-trips a design through export and import", () => {
    const { filename, text } = writeDesignFile(design);
    expect(filename).toBe("Mine.json");
    expect(readDesignFile(text)).toEqual({ design, findings: [] });
  });

  it("writes the current format version", () => {
    expect(JSON.parse(writeDesignFile(design).text)).toEqual({
      formatVersion: 1, designName: "Mine", frontHtml: design.frontHtml, backHtml: design.backHtml, cardCss: design.cardCss,
    });
  });

  it("reports script-capable content in an imported file", () => {
    const text = JSON.stringify({ designName: "S", frontHtml: '<img src=x onerror="x()">', backHtml: "", cardCss: "" });
    expect(readDesignFile(text).findings).toEqual(["onerror handler on <img>"]);
  });

  it("rejects a file that is not JSON", () => {
    expect(() => readDesignFile("not json")).toThrow(SyntaxError);
  });

  it("fills in missing parts of an older or partial file", () => {
    expect(readDesignFile('{"cardCss":""}').design).toEqual({ name: "Untitled", frontHtml: "", backHtml: "", cardCss: "" });
  });

  it("rejects JSON that is not a design", () => {
    expect(() => readDesignFile('{"hello":"world"}')).toThrow(/not a card design/);
  });
});
