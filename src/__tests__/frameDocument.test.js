import { describe, it, expect } from "vitest";
import { buildFrameDocument, MESSAGE } from "../preview/frameDocument";

const doc = buildFrameDocument({
  baseHref: "http://localhost/app/",
  tachyonsHref: "http://localhost/app/assets/tachyons.css",
});

describe("buildFrameDocument", () => {
  it("resolves relative asset paths against the app base", () => {
    expect(doc).toContain('<base href="http://localhost/app/">');
  });

  it("loads the bundled Tachyons stylesheet before the card CSS", () => {
    expect(doc.indexOf("tachyons.css")).toBeLessThan(doc.indexOf('id="card-css"'));
  });

  it("puts the card markup in an element with class card", () => {
    expect(doc).toMatch(/<div id="card-root" class="card">/);
  });

  it("wires the message types into the frame script", () => {
    expect(doc).toContain(MESSAGE.RENDER);
    expect(doc).toContain(MESSAGE.READY);
    expect(doc).not.toContain("__RENDER__");
    expect(doc).not.toContain("__READY__");
  });
});
