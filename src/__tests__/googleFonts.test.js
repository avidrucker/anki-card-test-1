import { describe, it, expect } from "vitest";
import { parseFamilySpec, parseCss2Url, fontsourceId } from "../../e2e/support/googleFonts.js";

describe("parseFamilySpec (Google Fonts CSS2 API)", () => {
  it("defaults to regular 400 when no axes are given", () => {
    expect(parseFamilySpec("VT323")).toEqual({ family: "VT323", faces: [{ style: "normal", weight: 400 }] });
  });

  it("reads a weight list", () => {
    expect(parseFamilySpec("Cinzel:wght@400;700;900").faces.map((f) => f.weight)).toEqual([400, 700, 900]);
  });

  it("reads ital,wght tuples", () => {
    expect(parseFamilySpec("Courier Prime:ital,wght@0,400;1,700").faces).toEqual([
      { style: "normal", weight: 400 }, { style: "italic", weight: 700 },
    ]);
  });

  it("reads an ital-only axis", () => {
    expect(parseFamilySpec("IM Fell English:ital@0;1").faces).toEqual([
      { style: "normal", weight: 400 }, { style: "italic", weight: 400 },
    ]);
  });
});

describe("parseCss2Url", () => {
  it("returns every family parameter", () => {
    const url = "https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Bangers&display=swap";
    expect(parseCss2Url(url).map((f) => f.family)).toEqual(["Caveat", "Bangers"]);
  });
});

describe("fontsourceId", () => {
  it("maps family names to @fontsource package names", () => {
    expect(fontsourceId("M PLUS Rounded 1c")).toBe("m-plus-rounded-1c");
    expect(fontsourceId("Press Start 2P")).toBe("press-start-2p");
  });
});
