// Lists the local media files a design refers to: files that, in Anki, must
// be in the collection's media folder for the design to look right offline.
//
// Routes searched:
//   cardCss    url(...)            (including @font-face src and backgrounds)
//              @import "..." / @import url(...)
//   frontHtml  src="..."  href="..."
//   backHtml   src="..."  href="..."
// Not local, so not listed: http(s):, protocol-relative //, data:, rooted
// /paths, #fragments, {{Field}} values, and anything inside a CSS or HTML
// comment.

const NOT_LOCAL = /^(?:[a-z][a-z0-9+.-]*:|\/|#|\{\{)/i;

const stripCssComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const stripHtmlComments = (html) => html.replace(/<!--[\s\S]*?-->/g, "");

/** @returns {{ file: string, part: string, route: "url" | "import" | "src" | "href" }[]} */
export function localMediaReferences({ cardCss = "", frontHtml = "", backHtml = "" }) {
  const found = [];
  const add = (raw, part, route) => {
    const file = raw.trim();
    if (file && !NOT_LOCAL.test(file)) found.push({ file, part, route });
  };

  const css = stripCssComments(cardCss);
  // @import "x", @import 'x', @import url(x), @import url("x"). A URL may itself
  // contain ";" (Google Fonts: wght@400;700), so match to the closing quote or ")".
  const IMPORT = /@import\s+(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|"([^"]*)"|'([^']*)')/gi;
  for (const m of css.matchAll(IMPORT)) add(m.slice(1).find((g) => g !== undefined), "cardCss", "import");
  const withoutImports = css.replace(IMPORT, "");
  for (const m of withoutImports.matchAll(/url\(\s*(["']?)([^"')]+?)\1\s*\)/gi)) add(m[2], "cardCss", "url");

  for (const part of ["frontHtml", "backHtml"]) {
    const html = stripHtmlComments({ frontHtml, backHtml }[part]);
    for (const m of html.matchAll(/\b(src|href)\s*=\s*(["'])(.*?)\2/gi)) add(m[3], part, m[1].toLowerCase());
    for (const m of html.matchAll(/\b(src|href)\s*=\s*([^\s"'>]+)/gi)) add(m[2], part, m[1].toLowerCase());
  }
  return found;
}
