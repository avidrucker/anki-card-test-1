// Pure helpers for the CSS that goes into the card preview frame.

// CDN @imports of libraries the designer ships with. A design keeps the CDN
// URL (so its CSS works when pasted into Anki); the preview loads the
// designer's own copy instead, and, as in Anki, only if the design imports it.
const IMPORT_RULE = /@import\s+(?:url\()?\s*['"]?([^'")\s;]+)['"]?\s*\)?([^;]*);?/g;

/**
 * Point @imports of bundled libraries at local copies.
 * @param {string} css
 * @param {Record<string, string>} localCopies  CDN URL fragment -> local URL,
 *   e.g. { "unpkg.com/tachyons": "https://host/app/assets/tachyons.min-1a2b.css" }
 */
export function localizeBundledImports(css, localCopies) {
  return css.replace(IMPORT_RULE, (rule, url, rest) => {
    const local = Object.entries(localCopies).find(([cdn]) => url.includes(cdn));
    const media = rest.trim();
    return local ? `@import url("${local[1]}")${media ? ` ${media}` : ""};` : rule;
  });
}

// Leading comments/whitespace, then one @charset/@import statement.
const LEADING_STATEMENT = /^(?:\s+|\/\*[\s\S]*?\*\/)*@(?:charset|import)\b(?:"[^"]*"|'[^']*'|[^;"'])*;/;

/**
 * Split CSS into its leading @charset/@import statements and the rest.
 * The preview puts them in separate <style> elements so that editing the
 * rest does not make the browser re-fetch the imported stylesheets (and drop
 * their fonts while it does). An @import anywhere else is invalid CSS that
 * browsers ignore, so it stays in `rest`, where it is ignored the same way.
 * @param {string} css
 * @returns {{ imports: string, rest: string }}
 */
export function splitLeadingImports(css) {
  let imports = "";
  let rest = css;
  for (let m; (m = LEADING_STATEMENT.exec(rest)); ) {
    imports += m[0];
    rest = rest.slice(m[0].length);
  }
  return { imports, rest };
}
