// Reading and writing a design as a .json file (Import / Export).
import { parseDesign, serializeDesign } from "../domain/designFormat";
import { findActiveContent } from "./activeContent";

/**
 * Read an imported design file.
 * @param {string} text  the file's contents
 * @returns {{ design: import("./designerState").Design, findings: string[] }}
 *   the design, and any script-capable content in it (see activeContent.js)
 * @throws {SyntaxError} if the file is not JSON
 * @throws {import("../domain/designFormat").DesignFormatError} if it is not a design
 */
export function readDesignFile(text) {
  const design = parseDesign(JSON.parse(text));
  return { design, findings: findActiveContent(design) };
}

/**
 * The file to export a design as.
 * @returns {{ filename: string, text: string }}
 */
export function writeDesignFile(design) {
  return { filename: `${design.name}.json`, text: JSON.stringify(serializeDesign(design)) };
}
