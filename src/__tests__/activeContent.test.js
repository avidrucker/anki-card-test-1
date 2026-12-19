// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { findActiveContent, stripActiveContent, summarizeFindings } from "../designer/activeContent";

const design = (frontHtml, backHtml = "") => ({ name: "t", frontHtml, backHtml, cardCss: "" });

const PAYLOADS = {
  "<script> element": "<script>alert(1)</script>",
  "onerror handler on <img>": '<img src="x" onerror="alert(1)">',
  "onload handler on <svg>": '<svg onload="alert(1)"></svg>',
  "script URL in href on <a>": '<a href="javascript:alert(1)">x</a>',
  "script URL in href on <a> (obfuscated)": '<a href=" jav&#x09;ascript:alert(1)">x</a>',
  "script URL in src on <iframe>": '<iframe src="data:text/html,<script>alert(1)</script>"></iframe>',
  "srcdoc on <iframe>": '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
  '<meta http-equiv="refresh">': '<meta http-equiv="refresh" content="0;url=https://example.com">',
  "<set> changing an href": '<svg><a><set attributeName="href" to="javascript:alert(1)"/><text>x</text></a></svg>',
};

describe("findActiveContent / stripActiveContent", () => {
  for (const [label, html] of Object.entries(PAYLOADS)) {
    it(`finds and removes: ${label}`, () => {
      const d = design(`<p>{{Front}}</p>${html}`);
      expect(findActiveContent(d).length, "found (prove)").toBeGreaterThan(0);
      const stripped = stripActiveContent(d);
      expect(findActiveContent(stripped), "nothing left after stripping").toEqual([]);
      expect(stripped.frontHtml, "the rest of the template is kept").toContain("<p>{{Front}}</p>");
    });
  }

  it("control: ordinary markup is reported clean and returned unchanged, byte for byte", () => {
    const html = '<!-- note --><div class="a" data-x="1">{{Front}}</div>\n<img src="{{Image}}"><a href="https://example.com">ok</a>' +
      '<svg><animate attributeName="opacity" values="0;1" dur="1s"/></svg><iframe src="https://example.com"></iframe><br/>';
    const d = design(html, "{{FrontSide}}<hr id=answer>{{Back}}");
    expect(findActiveContent(d)).toEqual([]);
    expect(stripActiveContent(d)).toEqual(d);
  });

  it("checks the back template too", () => {
    expect(findActiveContent(design("<p>ok</p>", '<button onclick="x()">b</button>'))).toEqual(["onclick handler on <button>"]);
  });

  it("built-in designs: only their replay buttons' onclick and image onerror are active content", () => {
    const kinds = new Set();
    for (const f of readdirSync("public").filter((f) => f.endsWith(".json") && f !== "dummy_card_data.json")) {
      const d = JSON.parse(readFileSync(`public/${f}`, "utf8"));
      for (const finding of findActiveContent(d)) kinds.add(finding.replace(/ on <.*>$/, ""));
      const stripped = stripActiveContent(d);
      expect(findActiveContent(stripped), f).toEqual([]);
    }
    expect([...kinds].sort()).toEqual(["onclick handler", "onerror handler"]);
  });

  it("summarizes repeated findings", () => {
    expect(summarizeFindings(["a", "b", "a"])).toEqual(["2 × a", "b"]);
  });
});
