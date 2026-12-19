// Pure helpers for the CSS that goes into the card preview frame.

// @imports for libraries the preview frame already loads locally. They stay in
// the saved design JSON so the CSS still works when pasted into Anki.
const BUNDLED_IMPORTS = ["unpkg.com/tachyons"];

const IMPORT_RULE = /@import\s+(?:url\()?\s*['"]?([^'")\s;]+)['"]?\s*\)?[^;]*;?/g;

/** Remove @import rules for libraries the preview already bundles. */
export function stripBundledImports(css) {
  return css.replace(IMPORT_RULE, (rule, url) =>
    BUNDLED_IMPORTS.some((b) => url.includes(b)) ? "" : rule
  );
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
