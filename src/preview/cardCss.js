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
