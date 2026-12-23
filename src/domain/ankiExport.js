// The Anki export model: one deck, one note type made from a design, and the
// notes to put in it. It says nothing about the file Anki imports (.apkg);
// an adapter will write that from a value this module has accepted.
//
// docs/spec/anki-export.md is the specification. Every rule below has the ID
// the spec gives it (D1, F2, …), and every rejection carries that ID.
//
// Policy: Anki silently rewrites some invalid names (it strips characters,
// appends "+" to duplicates, renames blanks to "blank"). A rewritten field name
// no longer matches the templates that use it, so this module rejects
// anything Anki would rewrite instead of exporting it and letting Anki change it.

import * as z from "zod";
import { parseTemplate, TemplateError } from "./template.js";

export const EXPORT_FORMAT_VERSION = 1;

/** Names Anki fills in itself; a template may use them without a field of that name. */
export const SPECIAL_FIELDS = ["FrontSide", "Card", "CardFlag", "Deck", "Subdeck", "Tags", "Type", "CardID"];

// Rust's char::is_whitespace (Unicode White_Space). Not JavaScript's \s, which
// also matches U+FEFF and does not match U+0085.
const WS = "\\t\\n\\v\\f\\r \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const LEADING_WS = new RegExp(`^[${WS}]`);
const TRAILING_WS = new RegExp(`[${WS}]$`);
const isAsciiControl = (code) => code <= 0x1f || code === 0x7f;
const hasCharCode = (s, test) => [...s].some((c) => test(c.charCodeAt(0)));

/** Anki compares note type field and template names with Unicode case folding; this approximates it. */
export const foldCase = (s) => s.toUpperCase().toLowerCase();

const problem = (rule, message) => ({ rule, message });
const notNfc = (s) => s !== s.normalize("NFC");

/** @returns {{rule: string, message: string} | null} */
export function noteTypeNameProblem(name) {
  if (name === "") return problem("NT1", "The note type name is empty.");
  if (name.includes('"')) return problem("NT1", 'The note type name contains a double quote (").');
  if (notNfc(name)) return problem("NT1", "The note type name is not in Unicode NFC form.");
  return null;
}

export function fieldNameProblem(name) {
  if (name === "") return problem("F2", "A field name is empty.");
  const bad = name.match(/[:{}"]/);
  if (bad) return problem("F2", `The field name "${name}" contains "${bad[0]}".`);
  if (LEADING_WS.test(name) || TRAILING_WS.test(name)) {
    return problem("F2", `The field name "${name}" starts or ends with whitespace.`);
  }
  if (/^[#/^]/.test(name)) return problem("F2", `The field name "${name}" starts with "${name[0]}".`);
  if (notNfc(name)) return problem("F3", `The field name "${name}" is not in Unicode NFC form.`);
  return null;
}

export function templateNameProblem(name) {
  if (name === "") return problem("T2", "A card template name is empty.");
  if (name.includes('"')) return problem("T2", `The card template name "${name}" contains a double quote (").`);
  if (notNfc(name)) return problem("T2", `The card template name "${name}" is not in Unicode NFC form.`);
  return null;
}

export function deckNameProblem(name) {
  if (hasCharCode(name, isAsciiControl)) return problem("D1", "The deck name contains a control character.");
  if (notNfc(name)) return problem("D1", "The deck name is not in Unicode NFC form.");
  for (const part of name.split("::")) {
    if (part === "") return problem("D1", `The deck name "${name}" has an empty part ("::" at an end, or "::::").`);
    if (LEADING_WS.test(part) || TRAILING_WS.test(part) || part.startsWith(":") || part.endsWith(":")) {
      return problem("D1", `The deck name part "${part}" starts or ends with whitespace or ":".`);
    }
  }
  return null;
}

export function tagProblem(tag) {
  if (tag === "") return problem("N5", "A tag is empty.");
  if (/[ \u3000]/.test(tag)) return problem("N5", `The tag "${tag}" contains a space (Anki would split it into two tags).`);
  if (hasCharCode(tag, isAsciiControl)) return problem("N5", `The tag "${tag}" contains a control character.`);
  if (notNfc(tag)) return problem("N5", `The tag "${tag}" is not in Unicode NFC form.`);
  for (const part of tag.split("::")) {
    if (part === "") return problem("N5", `The tag "${tag}" has an empty part ("::" at an end, or "::::").`);
    if (LEADING_WS.test(part) || TRAILING_WS.test(part)) {
      return problem("N5", `The tag part "${part}" starts or ends with whitespace.`);
    }
  }
  return null;
}

/** Anki strips these from field values (0x1f separates fields in its database). */
export function fieldValueProblem(value) {
  return hasCharCode(value, (code) => isAsciiControl(code) && code !== 0x0a && code !== 0x09)
    ? problem("N3", "A field value contains a control character other than newline or tab.")
    : null;
}

// Anki's is_cloze_conditional: "c" followed by something Rust parses as a u32.
const isClozeConditional = (key) => /^c\+?[0-9]+$/.test(key) && Number(key.slice(1)) <= 0xffffffff;

/**
 * The names a template uses, as Anki's all_referenced_field_names counts them:
 * {{Name}} and {{filter:Name}} keys, and {{#Name}}/{{^Name}} keys except c1, c2…
 */
export function referencedNames(template) {
  const names = new Set();
  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.type === "replacement") names.add(node.key);
      if (node.type === "conditional" || node.type === "negated") {
        if (!isClozeConditional(node.key)) names.add(node.key);
        walk(node.children);
      }
    }
  };
  walk(parseTemplate(template));
  return names;
}

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const checked = (schema, check) =>
  schema.superRefine((value, ctx) => {
    const found = check(value);
    if (found) ctx.addIssue({ code: "custom", message: found.message, params: { rule: found.rule } });
  });

const addIssue = (ctx, rule, path, message) => ctx.addIssue({ code: "custom", path, message, params: { rule } });

const Template = z
  .object({
    name: checked(z.string(), templateNameProblem),
    front: z.string().meta({ description: "Front (question) template, Anki's qfmt." }),
    back: z.string().meta({ description: "Back (answer) template, Anki's afmt." }),
  })
  .strict();

const NoteType = z
  .object({
    name: checked(z.string(), noteTypeNameProblem),
    kind: z.literal("standard").meta({ description: "NT2: only standard (not cloze) note types in format 1." }),
    fields: z.array(z.object({ name: checked(z.string(), fieldNameProblem) }).strict()).min(1),
    templates: z.array(Template).min(1),
    css: z.string(),
  })
  .strict();

const Note = z
  .object({
    guid: z.string().min(1).meta({ description: "N4: Anki's note ID across imports; unique in the export." }),
    fields: z.record(z.string(), checked(z.string(), fieldValueProblem)),
    tags: z.array(checked(z.string(), tagProblem)),
  })
  .strict();

function checkNoteType(noteType, ctx) {
  const fieldNames = noteType.fields.map((f) => f.name);

  const seenFields = new Map();
  fieldNames.forEach((name, i) => {
    const key = foldCase(name);
    if (seenFields.has(key)) {
      addIssue(ctx, "F4", ["noteType", "fields", i, "name"],
        `The field names "${fieldNames[seenFields.get(key)]}" and "${name}" differ only in case.`);
    } else seenFields.set(key, i);
  });

  const seenTemplates = new Map();
  const seenFronts = new Map();
  noteType.templates.forEach((template, i) => {
    const path = ["noteType", "templates", i];
    const key = foldCase(template.name);
    if (seenTemplates.has(key)) {
      addIssue(ctx, "T3", [...path, "name"], `Two card templates are named "${template.name}" (ignoring case).`);
    } else seenTemplates.set(key, i);

    if (seenFronts.has(template.front) && !/\{\{\s*Card\s*\}\}/.test(template.front)) {
      addIssue(ctx, "T7", [...path, "front"],
        `Card templates ${seenFronts.get(template.front) + 1} and ${i + 1} have the same front.`);
    } else if (!seenFronts.has(template.front)) seenFronts.set(template.front, i);

    let front, back;
    try {
      front = referencedNames(template.front);
      back = referencedNames(template.back);
    } catch (error) {
      if (!(error instanceof TemplateError)) throw error;
      addIssue(ctx, "T4", path, `Card template "${template.name}": ${error.message}`);
      return;
    }
    if (front.size === 0) {
      addIssue(ctx, "T5", [...path, "front"], `The front of card template "${template.name}" uses no field.`);
    }
    for (const name of [...front, ...back]) {
      if (name !== "" && !SPECIAL_FIELDS.includes(name) && !fieldNames.includes(name)) {
        addIssue(ctx, "T6", path, `Card template "${template.name}" uses "${name}", which is not a field of this note type.`);
        break;
      }
    }
  });
}

function checkNotes(fieldNames, notes, ctx) {
  const guids = new Map();
  notes.forEach((note, i) => {
    const path = ["notes", i];
    const keys = Object.keys(note.fields);
    const missing = fieldNames.filter((n) => !Object.hasOwn(note.fields, n));
    const extra = keys.filter((k) => !fieldNames.includes(k));
    if (missing.length || extra.length) {
      const parts = [];
      if (missing.length) parts.push(`missing ${missing.map((n) => `"${n}"`).join(", ")}`);
      if (extra.length) parts.push(`not in the note type: ${extra.map((n) => `"${n}"`).join(", ")}`);
      addIssue(ctx, "N2", [...path, "fields"], `Note ${i + 1}'s fields don't match the note type (${parts.join("; ")}).`);
    }
    if (guids.has(note.guid)) {
      addIssue(ctx, "N4", [...path, "guid"], `Notes ${guids.get(note.guid) + 1} and ${i + 1} have the same guid.`);
    } else guids.set(note.guid, i);
  });
}

export const AnkiExportSchema = z
  .object({
    formatVersion: z.literal(EXPORT_FORMAT_VERSION),
    deck: z.object({ name: checked(z.string(), deckNameProblem) }).strict(),
    noteType: NoteType,
    notes: z.array(Note).min(1),
  })
  .strict()
  .superRefine((value, ctx) => {
    checkNoteType(value.noteType, ctx);
    checkNotes(value.noteType.fields.map((f) => f.name), value.notes, ctx);
  })
  .meta({
    title: "Anki export",
    description: "Format 1 of the Anki Card Designer's export model (docs/spec/anki-export.md). "
      + "This JSON Schema checks structure only (rules V1, S1, F1, T1, N1, NT2); "
      + "the name, template and cross-value rules are checked by src/domain/ankiExport.js.",
  });

// Rule IDs for Zod's own (structural) issues, so every rejection has one.
const STRUCTURAL_RULES = [
  [/^noteType\.fields$/, "F1"],
  [/^noteType\.templates$/, "T1"],
  [/^noteType\.kind$/, "NT2"],
  [/^notes$/, "N1"],
  [/^notes\.\d+\.guid$/, "N4"],
  [/^formatVersion$/, "V1"],
];

/**
 * Check an export.
 * @param {unknown} data
 * @returns {{ ok: true, value: object } | { ok: false, issues: { rule: string, path: string, message: string }[] }}
 */
export function checkAnkiExport(data) {
  const result = AnkiExportSchema.safeParse(data);
  if (result.success) return { ok: true, value: result.data };
  const issues = result.error.issues.map((issue) => {
    const path = issue.path.join(".");
    const rule = issue.params?.rule ?? STRUCTURAL_RULES.find(([re]) => re.test(path))?.[1] ?? "S1";
    return { rule, path, message: issue.message };
  });
  return { ok: false, issues };
}
