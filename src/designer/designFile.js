// Reading and writing a design as a .json file (Import / Export).
import { toDesign } from "./designerState";
import { findActiveContent } from "./activeContent";

/**
 * Read an imported design file.
 * @param {string} text  the file's contents
 * @returns {{ design: import("./designerState").Design, findings: string[] }}
 *   the design, and any script-capable content in it (see activeContent.js)
 * @throws {SyntaxError} if the file is not JSON
 */
export function readDesignFile(text) {
  const design = toDesign(JSON.parse(text));
  return { design, findings: findActiveContent(design) };
}

/**
 * The file to export a design as.
 * @returns {{ filename: string, text: string }}
 */
export function writeDesignFile({ name, frontHtml, backHtml, cardCss }) {
  return { filename: `${name}.json`, text: JSON.stringify({ frontHtml, backHtml, cardCss, designName: name }) };
}
