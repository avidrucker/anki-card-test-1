import { describe, it, expect } from "vitest";
import { renderCard, parseTemplate, fieldIsEmpty } from "../domain/template";

const back = (template, fields, options) =>
  renderCard({ front: "{{F}}", back: template, fields: { F: "front", ...fields } }, options).back;

describe("fieldIsEmpty (Anki: only whitespace and empty <br>/<div>)", () => {
  it.each([[""], ["  \n\t"], ["<br>"], ["<BR/>"], ["<div></div>"], [" <br /> <div> "]])(
    "%j is empty", (text) => expect(fieldIsEmpty(text)).toBe(true));
  it.each([["a"], ["<img src=x>"], ["&nbsp;"], ["<p></p>"], ["0"]])(
    "%j is not empty", (text) => expect(fieldIsEmpty(text)).toBe(false));
});

describe("replacements", () => {
  it("replaces any field by name", () => {
    expect(back("{{Example}}", { Example: "e" })).toBe("e");
  });

  it("replaces every occurrence", () => {
    expect(back("{{A}}/{{A}}", { A: "x" })).toBe("x/x");
  });

  it("field names are case-sensitive, like Anki", () => {
    expect(back("{{a}}", { A: "x" })).toContain("there is no field called 'a'");
  });

  it("does not re-read field text as template syntax", () => {
    expect(back("{{A}}", { A: "{{#B}}x{{/B}} {{B}}", B: "b" })).toBe("{{#B}}x{{/B}} {{B}}");
  });

  it("leaves text without a closing }} alone", () => {
    expect(back("{{A", { A: "x" })).toBe("{{A");
  });

  it("text: filter strips HTML", () => {
    expect(back("{{text:A}}", { A: "<b>bold</b> &amp; plain" })).toBe("bold & plain");
  });

  it("type: filter is rendered by the caller with the side's template", () => {
    const typeAnswer = (field, template) => `[input for ${field}; template has ${template.length} chars]`;
    expect(back("{{type:A}}", { A: "x" }, { typeAnswer })).toBe("[input for A; template has 10 chars]");
  });

  it("unknown filters pass the text through", () => {
    expect(back("{{furigana:A}}", { A: "x" })).toBe("x");
  });
});

describe("conditionals", () => {
  const fields = { Full: "x", Empty: "", Br: "<br>" };

  it("{{#Field}} shows its content only when the field is non-empty", () => {
    expect(back("{{#Full}}yes{{/Full}}", fields)).toBe("yes");
    expect(back("{{#Empty}}yes{{/Empty}}", fields)).toBe("");
    expect(back("{{#Br}}yes{{/Br}}", fields)).toBe("");
  });

  it("{{^Field}} shows its content only when the field is empty", () => {
    expect(back("{{^Empty}}none{{/Empty}}", fields)).toBe("none");
    expect(back("{{^Full}}none{{/Full}}", fields)).toBe("");
  });

  it("nests", () => {
    const t = "{{#Full}}a{{#Empty}}b{{/Empty}}{{^Empty}}c{{/Empty}}{{/Full}}";
    expect(back(t, fields)).toBe("ac");
  });

  it("handles independent blocks", () => {
    expect(back("{{#Full}}F{{/Full}}|{{#Empty}}E{{/Empty}}", fields)).toBe("F|");
  });

  it("a conditional on an unknown field is an error, like Anki", () => {
    expect(back("{{#Nope}}x{{/Nope}}", fields)).toContain("Found '{{#Nope}}', but there is no field called 'Nope'");
  });

  it("errors inside a hidden branch still surface, like Anki", () => {
    expect(back("{{#Empty}}{{Nope}}{{/Empty}}", fields)).toContain("no field called 'Nope'");
  });
});

describe("syntax errors (Anki's messages)", () => {
  it("unclosed conditional", () => {
    expect(back("{{#F}}x", {})).toContain("Missing '{{/F}}'");
  });

  it("mismatched close", () => {
    expect(back("{{#F}}x{{/G}}", { G: "" })).toContain("Found '{{/G}}', but expected '{{/F}}'");
  });

  it("close without open", () => {
    expect(back("x{{/F}}", {})).toContain("Found '{{/F}}', but missing '{{#F}}' or '{{^F}}'");
  });

  it("an error on the back leaves the front intact", () => {
    const card = renderCard({ front: "{{F}}", back: "{{Nope}}", fields: { F: "front" } });
    expect(card.front).toBe("front");
    expect(card.back).toMatch(/^<div>Back template has a problem:<br>Found '\{\{Nope\}\}'/);
  });

  it("an error on the front is shown on both sides", () => {
    const card = renderCard({ front: "{{Nope}}", back: "{{F}}", fields: { F: "x" } });
    expect(card.front).toMatch(/^<div>Front template has a problem:/);
    expect(card.back).toBe(card.front);
  });

  it("escapes the message", () => {
    expect(back("{{<b>}}", {})).toContain("Found '{{&lt;b&gt;}}'");
  });
});

describe("FrontSide", () => {
  it("is the rendered front on the back", () => {
    const card = renderCard({ front: "Q: {{F}}", back: "{{FrontSide}}<hr id=answer>{{B}}", fields: { F: "f", B: "b" } });
    expect(card.back).toBe("Q: f<hr id=answer>b");
  });

  it("is empty on the front", () => {
    expect(renderCard({ front: "{{F}}{{FrontSide}}", back: "", fields: { F: "f" } }).front).toBe("f");
  });
});

describe("blank front (Anki: no non-empty field referenced)", () => {
  it("shows the blank-card message on both sides", () => {
    const card = renderCard({ front: "{{#F}}{{F}}{{/F}}", back: "{{B}}", fields: { F: "", B: "b" } });
    expect(card.front).toContain("The front of this card is blank.");
    expect(card.back).toContain("The front of this card is blank.");
  });

  it("static text alone counts as blank, as in Anki", () => {
    expect(renderCard({ front: "Question?", back: "", fields: { F: "x" } }).front)
      .toContain("The front of this card is blank.");
  });

  it("is not blank when a referenced field has content", () => {
    expect(renderCard({ front: "Q {{F}}", back: "", fields: { F: "x" } }).front).toBe("Q x");
  });

  it("a negated conditional on an empty field counts its children", () => {
    expect(renderCard({ front: "{{^E}}{{F}}{{/E}}", back: "", fields: { E: "", F: "x" } }).front).toBe("x");
  });
});

describe("parsing details", () => {
  it("keeps HTML comments untouched, including template syntax inside them", () => {
    expect(back("<!-- {{Nope}} -->{{A}}", { A: "a" })).toBe("<!-- {{Nope}} -->a");
  });

  it("supports the legacy {{=<% %>=}} syntax", () => {
    expect(back("{{=<% %>=}}<%A%> {{A}}", { A: "a" })).toBe("a {{A}}");
  });

  it("trims whitespace inside handlebars", () => {
    expect(back("{{ A }}|{{# A }}y{{/ A }}", { A: "a" })).toBe("a|y");
  });

  it("parses filters right to left, like Anki", () => {
    expect(parseTemplate("{{a:b:Field}}")).toEqual([{ type: "replacement", key: "Field", filters: ["b", "a"] }]);
  });
});
