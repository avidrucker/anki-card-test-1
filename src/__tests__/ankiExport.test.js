import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as fc from "fast-check";
import {
  checkAnkiExport, deckNameProblem, tagProblem, fieldNameProblem, templateNameProblem, noteTypeNameProblem,
} from "../domain/ankiExport";
import { ankiExportJsonSchemaText } from "../domain/ankiExportJsonSchema";

// Rule IDs are defined in docs/spec/anki-export.md.

const makeExport = () => ({
  formatVersion: 1,
  deck: { name: "Spanish::Verbs" },
  noteType: {
    name: "Blackboard and Chalk",
    kind: "standard",
    fields: [{ name: "Front" }, { name: "Back" }],
    templates: [{ name: "Card 1", front: "{{Front}}", back: "{{FrontSide}}<hr id=answer>{{Back}}" }],
    css: ".card {}",
  },
  notes: [{ guid: "g1", fields: { Front: "hola", Back: "hello" }, tags: ["spanish::basics"] }],
});

const rulesBroken = (data) => {
  const result = checkAnkiExport(data);
  return result.ok ? [] : [...new Set(result.issues.map((i) => i.rule))];
};

const withChange = (change) => {
  const data = makeExport();
  change(data);
  return data;
};

const addField = (data, name) => {
  data.noteType.fields.push({ name });
  data.notes[0].fields[name] = "x";
};

describe("Anki export: one change breaks one rule", () => {
  it("control: the unchanged export is accepted", () => {
    expect(checkAnkiExport(makeExport())).toEqual({ ok: true, value: makeExport() });
  });

  // [rule, what changes, change]. Each change breaks exactly that rule and no other.
  const cases = [
    ["V1", "format version 2", (d) => { d.formatVersion = 2; }],
    ["S1", "an unknown top-level key", (d) => { d.extra = true; }],
    ["D1", "deck name ending in ::", (d) => { d.deck.name = "Spanish::"; }],
    ["NT1", "note type name with a double quote", (d) => { d.noteType.name = 'My "card"'; }],
    ["NT2", "cloze note type", (d) => { d.noteType.kind = "cloze"; }],
    ["F1", "no fields", (d) => {
      d.noteType.fields = [];
      d.noteType.templates[0] = { name: "Card 1", front: "{{Tags}}", back: "{{FrontSide}}" };
      d.notes[0].fields = {};
    }],
    ["F2", "field name with a colon", (d) => addField(d, "Bad:Name")],
    ["F2", "field name starting with #", (d) => addField(d, "#Notes")],
    ["F2", "field name ending with U+0085 (Rust whitespace)", (d) => addField(d, "Notes\u0085")],
    ["F3", "field name not in NFC", (d) => addField(d, "Cafe\u0301")],
    ["F4", "two field names differing only in case", (d) => addField(d, "front")],
    ["T1", "no templates", (d) => { d.noteType.templates = []; }],
    ["T2", "template name with a double quote", (d) => { d.noteType.templates[0].name = 'Card "1"'; }],
    ["T3", "two template names differing only in case", (d) => {
      d.noteType.templates.push({ name: "card 1", front: "{{Back}}", back: "{{Front}}" });
    }],
    ["T4", "unclosed {{#Front}}", (d) => { d.noteType.templates[0].front = "{{#Front}}{{Front}}"; }],
    ["T5", "a front that uses no field", (d) => { d.noteType.templates[0].front = "<b>static</b>"; }],
    ["T6", "a back using {{front}} (case differs from the field)", (d) => { d.noteType.templates[0].back += "{{front}}"; }],
    ["T7", "two templates with the same front", (d) => {
      d.noteType.templates.push({ name: "Card 2", front: "{{Front}}", back: "{{Back}}" });
    }],
    ["N1", "no notes", (d) => { d.notes = []; }],
    ["N2", "a note missing a field", (d) => { delete d.notes[0].fields.Back; }],
    ["N2", "a note with a field the note type lacks", (d) => { d.notes[0].fields.Extra = ""; }],
    ["N3", "a field value containing U+001F", (d) => { d.notes[0].fields.Back = "a\u001fb"; }],
    ["N4", "two notes with the same guid", (d) => { d.notes.push(structuredClone(d.notes[0])); }],
    ["N4", "an empty guid", (d) => { d.notes[0].guid = ""; }],
    ["N5", "a tag with a space", (d) => { d.notes[0].tags = ["two words"]; }],
    ["N5", "a tag ending in ::", (d) => { d.notes[0].tags = ["spanish::"]; }],
  ];

  it.each(cases)("prove: %s rejects %s", (rule, _what, change) => {
    expect(rulesBroken(withChange(change))).toEqual([rule]);
  });

  // Edges where Anki accepts something that looks wrong; the rules must accept it too.
  const accepted = [
    ["T7 allows the same front when it contains {{Card}}", (d) => {
      d.noteType.templates[0].front = "{{Card}} {{Front}}";
      d.noteType.templates.push({ name: "Card 2", front: "{{Card}} {{Front}}", back: "{{Back}}" });
    }],
    ["T5 counts a special name such as {{Tags}}", (d) => { d.noteType.templates[0].front = "{{Tags}}"; }],
    ["T5 counts {{#Front}}…{{/Front}}", (d) => { d.noteType.templates[0].front = "{{#Front}}shown{{/Front}}"; }],
    ["T6 ignores {{#c1}} (a cloze conditional)", (d) => { d.noteType.templates[0].back += "{{#c1}}x{{/c1}}"; }],
    ["N3 allows newline and tab", (d) => { d.notes[0].fields.Back = "a\nb\tc"; }],
    ["N5 allows a tag with :: between parts", (d) => { d.notes[0].tags = ["a::b::c"]; }],
    ["F2 allows # after the first character", (d) => addField(d, "Notes #2")],
  ];

  it.each(accepted)("%s", (_what, change) => {
    expect(rulesBroken(withChange(change))).toEqual([]);
  });

  it("reports every rule a value breaks, each with its path", () => {
    const data = withChange((d) => {
      d.deck.name = "a::";
      d.notes[0].tags = ["a b"];
    });
    const result = checkAnkiExport(data);
    expect(result.ok).toBe(false);
    expect(result.issues.map(({ rule, path }) => [rule, path])).toEqual([
      ["D1", "deck.name"],
      ["N5", "notes.0.tags.0"],
    ]);
  });
});

// ---------------------------------------------------------------------------
// The name rules against a port of Anki's rewriting code.
//
// The port rewrites a name the way Anki stores it; a rule here lists what is
// forbidden. The rules are right when they accept exactly the names the port
// leaves unchanged. Sources (ankitects/anki at fd8bcb4): decks/name.rs,
// tags/register.rs + tags/mod.rs, notetype/fields.rs, notetype/templates.rs,
// notetype/mod.rs (prepare_for_update, normalize_names).
// ---------------------------------------------------------------------------

// Rust char::is_whitespace: the Unicode White_Space property.
const RUST_WHITESPACE = new Set([
  "\t", "\n", "\v", "\f", "\r", " ", "\u0085", "\u00a0", "\u1680",
  ..."\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a",
  "\u2028", "\u2029", "\u202f", "\u205f", "\u3000",
]);
const isAsciiControl = (c) => c.length === 1 && (c.charCodeAt(0) <= 0x1f || c === "\x7f");
const trimStartWhile = (s, drop) => { const cs = [...s]; while (cs.length && drop(cs[0])) cs.shift(); return cs.join(""); };
const trimEndWhile = (s, drop) => { const cs = [...s]; while (cs.length && drop(cs.at(-1))) cs.pop(); return cs.join(""); };
const trimWhile = (s, drop) => trimEndWhile(trimStartWhile(s, drop), drop);
const isWs = (c) => RUST_WHITESPACE.has(c);
const removeChars = (s, bad) => [...s].filter((c) => !bad(c)).join("");

const anki = {
  // decks/name.rs: from_human_name → normalized_deck_name_component
  deckName: (name) => name.split("::").map((comp) => {
    const out = trimWhile(removeChars(comp.normalize("NFC"), isAsciiControl), (c) => isWs(c) || c === ":");
    return out === "" ? "blank" : out;
  }).join("::"),
  // tags/mod.rs split_tags, then tags/register.rs normalize_tag_name on each
  tags: (text) => text.split(/[ \u3000]/).filter((t) => t !== "").map((tag) => tag.split("::").map((comp) => {
    const out = trimWhile(removeChars(comp.normalize("NFC"), (c) => isAsciiControl(c) || c === " " || c === "\u3000"), isWs);
    return out === "" ? "blank" : out;
  }).join("::")),
  // notetype/mod.rs normalize_names, then notetype/fields.rs fix_name (null = refused)
  fieldName: (name) => {
    const nfc = name.normalize("NFC");
    if (nfc === "") return null;
    const removed = removeChars(nfc, (c) => ':{}"'.includes(c));
    const fixed = trimStartWhile(trimWhile(removed, isWs), (c) => "#/^".includes(c) || isWs(c));
    return fixed === "" ? null : fixed;
  },
  // normalize_names, then notetype/templates.rs fix_name
  templateName: (name) => {
    const nfc = name.normalize("NFC");
    if (nfc === "") return null;
    const fixed = nfc.replaceAll('"', "");
    return fixed === "" ? null : fixed;
  },
  // prepare_for_update: strip ", refuse empty, then normalize_names
  noteTypeName: (name) => {
    const fixed = name.replaceAll('"', "");
    return fixed === "" ? null : fixed.normalize("NFC");
  },
};

const keepsUnchanged = {
  deckName: (s) => anki.deckName(s) === s,
  tag: (s) => { const tags = anki.tags(s); return tags.length === 1 && tags[0] === s; },
  fieldName: (s) => anki.fieldName(s) === s,
  templateName: (s) => anki.templateName(s) === s,
  noteTypeName: (s) => anki.noteTypeName(s) === s,
};

// Strings built from the characters these rules treat specially, plus plain letters.
const tricky = fc.array(fc.constantFrom(
  "a", "B", "ab", "é", "e", "\u0301", ":", "::", "{", "}", '"', "#", "/", "^",
  " ", "\t", "\n", "\u0085", "\ufeff", "\u00a0", "\u3000", "\u0000", "\u001f", "\u007f",
), { maxLength: 7 }).map((parts) => parts.join(""));
const names = fc.oneof({ weight: 4, arbitrary: tricky }, { weight: 1, arbitrary: fc.string({ maxLength: 6 }) });

const RUNS = 5000;
const agrees = (rule, oracle) => (s) => (rule(s) === null) === oracle(s);

const nameRules = [
  ["deck names (D1)", deckNameProblem, keepsUnchanged.deckName],
  ["tags (N5)", tagProblem, keepsUnchanged.tag],
  ["field names (F2, F3)", fieldNameProblem, keepsUnchanged.fieldName],
  ["card template names (T2)", templateNameProblem, keepsUnchanged.templateName],
  ["note type names (NT1)", noteTypeNameProblem, keepsUnchanged.noteTypeName],
];

describe("name rules accept exactly what Anki stores unchanged", () => {
  it.each(nameRules)("%s", async (_what, rule, oracle) => {
    await fc.assert(fc.property(names, agrees(rule, oracle)), { numRuns: RUNS, seed: 20261223 });
  });

  it.each(nameRules)("control: the generated %s include both accepted and rejected names", async (_what, _rule, oracle) => {
    const sample = await fc.sample(names, { numRuns: RUNS, seed: 20261223 });
    const accepted = sample.filter(oracle).length;
    expect(accepted).toBeGreaterThan(RUNS * 0.05);
    expect(sample.length - accepted).toBeGreaterThan(RUNS * 0.05);
  });

  it("control: the comparison catches a rule that trims with JavaScript's \\s instead of Rust's whitespace", async () => {
    const jsTrimRule = (s) => (s === "" || /[:{}"]/.test(s) || s !== s.trim() || /^[#/^]/.test(s) || s !== s.normalize("NFC")
      ? "rejected" : null);
    await expect(fc.assert(fc.property(names, agrees(jsTrimRule, keepsUnchanged.fieldName)), { numRuns: RUNS, seed: 20261223 }))
      .rejects.toThrow(/Property failed/);
  });

  it("control: the comparison catches a field rule that forgets leading ^", async () => {
    const forgetsCaret = (s) => (fieldNameProblem(s) === null || /^\^/.test(s) ? null : "rejected");
    await expect(fc.assert(fc.property(names, agrees(forgetsCaret, keepsUnchanged.fieldName)), { numRuns: RUNS, seed: 20261223 }))
      .rejects.toThrow(/Property failed/);
  });
});

describe("JSON Schema", () => {
  it("the committed docs/spec/anki-export.schema.json is what `pnpm run spec:schema` writes now", () => {
    const committed = readFileSync(new URL("../../docs/spec/anki-export.schema.json", import.meta.url), "utf8");
    expect(committed).toBe(ankiExportJsonSchemaText());
  });
});
