import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { localMediaReferences } from "../domain/mediaReferences";

// A design that refers to one local file by each route the scanner must find,
// and to several things it must not report.
const design = {
  cardCss: `
    @import url("_shared.css");
    @import 'plain-import.css';
    @import url(https://fonts.googleapis.com/css2?family=X);
    @import url("https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&display=swap");
    @import url("semi;colon.css");
    @font-face { font-family: a; src: url(font.woff2) format("woff2"), url(https://cdn.example/font.woff2); }
    .bg { background: url('bg.jpg'); }
    .data { background: url(data:image/png;base64,AAAA); }
    .abs { background: url(/rooted.png); }
    .hash { filter: url(#chalkEffect); }
    /* .old { background: url(commented-out-css.png); } */
  `,
  frontHtml: `
    <img src="picture.png"> <img src='{{picture}}'> <img src="https://x.example/y.png">
    <link rel="stylesheet" href="linked.css">
    <a href="https://example.com">credit</a>
    <!-- <img src="commented-out-html.jpg"> -->
  `,
  backHtml: `<audio src="sound.mp3"></audio><img src="data:image/gif;base64,R0lG">`,
};

describe("localMediaReferences", () => {
  const found = localMediaReferences(design);
  const files = found.map((r) => r.file).sort();

  it("prove: finds a local file by every route", () => {
    expect(files).toEqual([
      "_shared.css", "bg.jpg", "font.woff2", "linked.css", "picture.png", "plain-import.css", "semi;colon.css", "sound.mp3",
    ]);
  });

  it("says which route and which part of the design each one comes from", () => {
    const by = Object.fromEntries(found.map((r) => [r.file, `${r.part}:${r.route}`]));
    expect(by).toEqual({
      "_shared.css": "cardCss:import",
      "plain-import.css": "cardCss:import",
      "semi;colon.css": "cardCss:import",
      "font.woff2": "cardCss:url",
      "bg.jpg": "cardCss:url",
      "picture.png": "frontHtml:src",
      "linked.css": "frontHtml:href",
      "sound.mp3": "backHtml:src",
    });
  });

  it("control: ignores web URLs, data URLs, rooted paths, #fragments, {{fields}} and commented-out code", () => {
    for (const notLocal of ["fonts.googleapis.com", "cdn.example", "data:", "/rooted.png", "#chalkEffect",
      "{{picture}}", "x.example", "example.com", "commented-out-css.png", "commented-out-html.jpg", "url(", "wght@"]) {
      expect(files.join(" ")).not.toContain(notLocal);
    }
  });

  it("control: a design with no local files gives an empty list", () => {
    expect(localMediaReferences({ cardCss: ".a{color:red}", frontHtml: "{{term}}", backHtml: "{{FrontSide}}" })).toEqual([]);
  });
});

describe("the built-in designs", () => {
  const designs = readdirSync("public")
    .filter((f) => f.endsWith(".json") && f !== "dummy_card_data.json")
    .map((f) => [f.replace(/\.json$/, ""), JSON.parse(readFileSync(`public/${f}`, "utf8"))]);

  it("every local file a built-in design refers to exists in public/", () => {
    const missing = designs.flatMap(([name, d]) =>
      localMediaReferences(d).filter((r) => !existsInPublic(r.file)).map((r) => `${name}: ${r.file}`));
    expect(missing).toEqual([]);
  });
});

function existsInPublic(file) {
  try { readFileSync(`public/${file}`); return true; } catch { return false; }
}
