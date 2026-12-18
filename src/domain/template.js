// Anki card-template rendering, following Anki's own engine
// (ankitects/anki rslib/src/template.rs): templates are parsed into a tree
// first, so field values are never re-read as template syntax.
//
// Supported: {{Field}}, {{filter:Field}}, {{#Field}}…{{/Field}},
// {{^Field}}…{{/Field}}, {{FrontSide}}, <!-- comments --> (left untouched),
// the legacy {{=<% %>=}} alternate syntax, and Anki's error and
// blank-front messages. Filters: "text" (strip HTML) and "type" (rendered by
// the caller via options.typeAnswer). Other filters pass the text through
// unchanged; Anki implements some of them (furigana, hint, cloze…).

const COMMENT_START = "<!--";
const COMMENT_END = "-->";
const ALT_SYNTAX = "{{=<% %>=}}";

const TEMPLATE_ERROR_LINK = "https://docs.ankiweb.net/manual/templates/errors#template-syntax-error";
const TEMPLATE_BLANK_LINK = "https://docs.ankiweb.net/manual/templates/errors#front-of-card-is-blank";

export class TemplateError extends Error {}

// ---------------------------------------------------------------------------
// Lexing and parsing
// ---------------------------------------------------------------------------

function classifyHandle(raw) {
  const s = raw.replace(/^\{+/, "").trim();
  if (s.length < 2) return { type: "replacement", value: s };
  if (s[0] === "#") return { type: "open", value: s.slice(1).trimStart() };
  if (s[0] === "/") return { type: "close", value: s.slice(1).trimStart() };
  if (s[0] === "^") return { type: "openNegated", value: s.slice(1).trimStart() };
  return { type: "replacement", value: s };
}

function* tokens(template) {
  let input = template;
  let [open, close] = ["{{", "}}"];
  if (input.trimStart().startsWith(ALT_SYNTAX)) {
    input = input.trimStart().slice(ALT_SYNTAX.length);
    [open, close] = ["<%", "%>"];
  }
  let textStart = 0;
  let i = 0;
  while (i < input.length) {
    let token = null;
    let end = -1;
    if (input.startsWith(open, i)) {
      end = input.indexOf(close, i + open.length);
      if (end !== -1) {
        token = classifyHandle(input.slice(i + open.length, end));
        end += close.length;
      }
    }
    if (!token && input.startsWith(COMMENT_START, i)) {
      end = input.indexOf(COMMENT_END, i + COMMENT_START.length);
      if (end !== -1) {
        token = { type: "comment", value: input.slice(i + COMMENT_START.length, end) };
        end += COMMENT_END.length;
      }
    }
    if (token) {
      if (i > textStart) yield { type: "text", value: input.slice(textStart, i) };
      yield token;
      i = textStart = end;
    } else {
      i++;
    }
  }
  if (textStart < input.length) yield { type: "text", value: input.slice(textStart) };
}

function parseInner(iter, openTag) {
  const nodes = [];
  for (let next = iter.next(); !next.done; next = iter.next()) {
    const t = next.value;
    switch (t.type) {
      case "text":
      case "comment":
        nodes.push(t);
        break;
      case "replacement": {
        const parts = t.value.split(":").reverse(); // Anki: rsplit(':')
        nodes.push({ type: "replacement", key: parts[0], filters: parts.slice(1) });
        break;
      }
      case "open":
      case "openNegated":
        nodes.push({
          type: t.type === "open" ? "conditional" : "negated",
          key: t.value,
          children: parseInner(iter, t.value),
        });
        break;
      case "close":
        if (openTag === t.value) return nodes;
        throw new TemplateError(openTag !== null
          ? `Found '{{/${t.value}}}', but expected '{{/${openTag}}}'`
          : `Found '{{/${t.value}}}', but missing '{{#${t.value}}}' or '{{^${t.value}}}'`);
    }
  }
  if (openTag !== null) throw new TemplateError(`Missing '{{/${openTag}}}'`);
  return nodes;
}

/** Parse a template into a tree. Throws TemplateError on bad syntax. */
export function parseTemplate(template) {
  return parseInner(tokens(template), null);
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** Anki: empty if only whitespace and/or empty <br>/<div> tags. */
export function fieldIsEmpty(text) {
  return /^(?:\s|<\/?(?:br|div) ?\/?>)*$/i.test(text);
}

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const ENTITIES = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const stripHtml = (s) => s.replace(/<[^>]*>/g, "").replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]);

function applyFilters(text, filters, key, options) {
  if (filters.length && filters[filters.length - 1] === "type") {
    return options.typeAnswer ? options.typeAnswer(key, options.template) : "";
  }
  return filters.reduce((acc, f) => (f === "text" ? stripHtml(acc) : acc), text);
}

function renderNodes(nodes, ctx, out) {
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        out.push(node.value);
        break;
      case "comment":
        out.push(COMMENT_START, node.value, COMMENT_END);
        break;
      case "replacement":
        if (node.key === "FrontSide") {
          out.push(ctx.frontSide ?? "");
        } else if (node.key === "" && node.filters.length) {
          // Anki: an empty field name with a filter means "filter adds its own text".
        } else if (!Object.hasOwn(ctx.fields, node.key)) {
          const filters = [...node.filters].reverse().concat("").join(":");
          throw new TemplateError(`Found '{{${filters}${node.key}}}', but there is no field called '${node.key}'`);
        } else {
          out.push(applyFilters(ctx.fields[node.key], node.filters, node.key, { ...ctx.options, template: ctx.template }));
        }
        break;
      case "conditional":
      case "negated": {
        if (!Object.hasOwn(ctx.fields, node.key)) {
          const prefix = node.type === "negated" ? "^" : "#";
          throw new TemplateError(`Found '{{${prefix}${node.key}}}', but there is no field called '${node.key}'`);
        }
        const show = ctx.nonEmpty.has(node.key) !== (node.type === "negated");
        // Like Anki, render hidden branches too so their errors still surface.
        renderNodes(node.children, ctx, show ? out : []);
        break;
      }
    }
  }
}

/** Anki's check: does the template reference any non-empty field? */
function templateIsEmpty(nodes, nonEmpty) {
  for (const node of nodes) {
    if (node.type === "replacement" && nonEmpty.has(node.key)) return false;
    if (node.type === "conditional" && nonEmpty.has(node.key) && !templateIsEmpty(node.children, nonEmpty)) return false;
    if (node.type === "negated" && !nonEmpty.has(node.key) && !templateIsEmpty(node.children, nonEmpty)) return false;
  }
  return true;
}

const errorHtml = (side, message) =>
  `<div>${side} template has a problem:<br>${escapeHtml(message)}<br><a href='${TEMPLATE_ERROR_LINK}'>More information</a></div>`;

const BLANK_FRONT_HTML =
  `<div>The front of this card is blank.<br><a href='${TEMPLATE_BLANK_LINK}'>More information</a></div>`;

/**
 * Render both sides of a card the way Anki does.
 * @param {object} card
 * @param {string} card.front  front (question) template
 * @param {string} card.back   back (answer) template
 * @param {Record<string, string>} card.fields  field name → HTML value
 * @param {{ typeAnswer?: (field: string, template: string) => string }} [options]
 *   typeAnswer renders {{type:Field}}; it gets the template being rendered.
 * @returns {{ front: string, back: string }}
 */
export function renderCard({ front, back, fields }, options = {}) {
  const nonEmpty = new Set(Object.keys(fields).filter((k) => !fieldIsEmpty(fields[k])));
  const ctx = { fields, nonEmpty, options, frontSide: null };

  let frontHtml;
  try {
    const nodes = parseTemplate(front);
    const out = [];
    renderNodes(nodes, { ...ctx, template: front }, out);
    if (templateIsEmpty(nodes, nonEmpty)) {
      return { front: out.join("") + BLANK_FRONT_HTML, back: BLANK_FRONT_HTML };
    }
    frontHtml = out.join("");
  } catch (e) {
    if (!(e instanceof TemplateError)) throw e;
    const html = errorHtml("Front", e.message);
    return { front: html, back: html };
  }

  try {
    const out = [];
    renderNodes(parseTemplate(back), { ...ctx, template: back, frontSide: frontHtml }, out);
    return { front: frontHtml, back: out.join("") };
  } catch (e) {
    if (!(e instanceof TemplateError)) throw e;
    return { front: frontHtml, back: errorHtml("Back", e.message) };
  }
}
