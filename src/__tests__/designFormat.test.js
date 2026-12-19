import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { parseDesign, serializeDesign, DesignFormatError, FORMAT_VERSION } from "../domain/designFormat";

const design = { name: "Mine", frontHtml: "<p>{{term}}</p>", backHtml: "{{FrontSide}}", cardCss: ".card{}" };

describe("design format", () => {
  it("round-trips the current version", () => {
    const saved = serializeDesign(design);
    expect(saved.formatVersion).toBe(FORMAT_VERSION);
    expect(parseDesign(JSON.parse(JSON.stringify(saved)))).toEqual(design);
  });

  it("writes the keys older versions of the designer read", () => {
    const { designName, frontHtml, backHtml, cardCss } = serializeDesign(design);
    expect({ designName, frontHtml, backHtml, cardCss }).toEqual({
      designName: "Mine", frontHtml: design.frontHtml, backHtml: design.backHtml, cardCss: design.cardCss,
    });
  });

  it("reads version 0 files (no formatVersion), including partial ones", () => {
    expect(parseDesign({ designName: "Old", frontHtml: "f", backHtml: "b", cardCss: "c" }))
      .toEqual({ name: "Old", frontHtml: "f", backHtml: "b", cardCss: "c" });
    expect(parseDesign({ cardCss: "c" })).toEqual({ name: "Untitled", frontHtml: "", backHtml: "", cardCss: "c" });
  });

  it("keeps empty strings (an empty template is still a template)", () => {
    expect(parseDesign({ frontHtml: "", backHtml: "", cardCss: "" }).frontHtml).toBe("");
  });

  it("names a built-in design after its file", () => {
    expect(parseDesign({ designName: "Other", cardCss: "" }, { name: "Index Card" }).name).toBe("Index Card");
  });

  const bad = {
    "an array": [[]],
    "null": [null],
    "a number": [3],
    "JSON without any template": [{ hello: "world" }],
    "a template that is not text": [{ frontHtml: 42 }],
    "a name that is not text": [{ designName: {}, frontHtml: "" }],
    "a newer format version": [{ formatVersion: FORMAT_VERSION + 1, frontHtml: "" }, /newer version/],
    "an invalid format version": [{ formatVersion: "1", frontHtml: "" }, /invalid format version/],
  };
  for (const [label, [data, message]] of Object.entries(bad)) {
    it(`rejects ${label}`, () => {
      expect(() => parseDesign(data)).toThrow(DesignFormatError);
      if (message) expect(() => parseDesign(data)).toThrow(message);
    });
  }

  it("every built-in design is current-version and parses", () => {
    for (const f of readdirSync("public").filter((f) => f.endsWith(".json") && f !== "dummy_card_data.json")) {
      const data = JSON.parse(readFileSync(`public/${f}`, "utf8"));
      expect(data.formatVersion, f).toBe(FORMAT_VERSION);
      expect(() => parseDesign(data, { name: f.slice(0, -5) }), f).not.toThrow();
    }
  });
});
