import { describe, it, expect } from "vitest";
import { findUnsupported } from "../../compat/checkCss.js";
import { classify, versionRange } from "../../compat/report.js";
import { ANKI_TARGETS } from "../../compat/anki-targets.js";

const OLD_CHROME = [{ id: "old", query: "chrome 100" }];
const NEW_CHROME = [{ id: "new", query: "chrome 140" }];
const IOS = [{ id: "ios", query: "ios_saf >= 15.2" }];
const missingFor = (findings, feature) =>
  findings.filter((f) => f.feature === feature).flatMap((f) => f.targets.flatMap((t) => t.missing));

describe("findUnsupported — whole features (caniuse via doiuse)", () => {
  it("flags :has() for Chrome 100 (control: not for Chrome 140)", async () => {
    expect(missingFor(await findUnsupported(".a:has(b){color:red}", OLD_CHROME), "css-has")).toEqual(["chrome 100"]);
    expect(await findUnsupported(".a:has(b){color:red}", NEW_CHROME)).toEqual([]);
  });

  it("reports the line of the use", async () => {
    const [f] = await findUnsupported(".x{}\n.a:has(b){color:red}", OLD_CHROME);
    expect(f.line).toBe(2);
  });
});

describe("findUnsupported — value rules for caniuse's partial marks", () => {
  it("mix-blend-mode: color is unsupported on iOS; multiply is fine", async () => {
    expect(missingFor(await findUnsupported(".a{mix-blend-mode:color}", IOS), "css-mixblendmode")).toContain("ios_saf 27.3");
    expect(await findUnsupported(".a{mix-blend-mode:multiply}", IOS)).toEqual([]);
  });

  it("background-attachment: fixed (also in the shorthand) has no effect on iOS; scroll is fine", async () => {
    expect(missingFor(await findUnsupported(".a{background-attachment:fixed}", IOS), "background-attachment").length).toBeGreaterThan(0);
    expect(missingFor(await findUnsupported(".a{background:url(x.jpg) center fixed}", IOS), "background-attachment").length).toBeGreaterThan(0);
    expect(await findUnsupported(".a{background-attachment:scroll}", IOS)).toEqual([]);
  });

  it("overflow: clip is flagged only for iOS before 16", async () => {
    const missing = missingFor(await findUnsupported(".a{overflow:clip}", IOS), "css-overflow");
    expect(missing).toContain("ios_saf 15.4");
    expect(missing).not.toContain("ios_saf 16.0");
    expect(await findUnsupported(".a{overflow:hidden}", IOS)).toEqual([]);
  });

  it("appearance: none is fine on iOS 15.2; auto is not", async () => {
    expect(await findUnsupported(".a{appearance:none}", IOS)).toEqual([]);
    expect(missingFor(await findUnsupported(".a{appearance:auto}", IOS), "css-appearance")).toContain("ios_saf 15.2-15.3");
  });
});

describe("classify", () => {
  const findings = [
    { feature: "f1", title: "F1", line: 1, targets: [{ id: "ios", missing: ["ios_saf 15.4"], partial: [] }] },
    { feature: "f2", title: "F2", line: 2, targets: [{ id: "ios", missing: [], partial: ["ios_saf 15.4"] }] },
  ];

  it("unsupported uses are errors unless accepted; partial support is a warning", () => {
    const r = classify("Theme", findings, []);
    expect(r.errors.map((e) => e.feature)).toEqual(["f1"]);
    expect(r.warnings.map((e) => e.feature)).toEqual(["f2"]);
  });

  it("accepts by exact theme or '*', and only for the named target", () => {
    expect(classify("Theme", findings, [{ theme: "Theme", feature: "f1", target: "ios", reason: "r" }]).errors).toEqual([]);
    expect(classify("Theme", findings, [{ theme: "*", feature: "f1", target: "ios", reason: "r" }]).known[0].reason).toBe("r");
    expect(classify("Theme", findings, [{ theme: "Other", feature: "f1", target: "ios", reason: "r" }]).errors).toHaveLength(1);
    expect(classify("Theme", findings, [{ theme: "*", feature: "f1", target: "desktop", reason: "r" }]).errors).toHaveLength(1);
  });
});

describe("targets and formatting", () => {
  it("every Anki target query resolves to real browser versions", async () => {
    const { default: browserslist } = await import("browserslist");
    for (const t of ANKI_TARGETS) expect(browserslist(t.query).length, t.query).toBeGreaterThan(0);
  });

  it("formats version ranges oldest to newest", () => {
    expect(versionRange(["ios_saf 27.3", "ios_saf 16.0", "ios_saf 15.2-15.3"])).toBe("ios_saf 15.2-15.3 – 27.3");
    expect(versionRange(["chrome 140"])).toBe("chrome 140");
  });
});
