// The design file format: the JSON of a built-in design (public/*.json), an
// exported design, and an imported one. All reading and writing of it goes
// through this module.
//
// Versions:
//   0  (no formatVersion key) { designName?, frontHtml, backHtml, cardCss }
//      Files exported before 2026-12, and built-in designs until then.
//   1  The same keys plus formatVersion: 1. Older versions of the designer
//      ignore the extra key, so they can still read version 1 files.
//
// To change the format: add version 2 here, make parseDesign upgrade
// versions 0 and 1 to it, and write it from serializeDesign.

export const FORMAT_VERSION = 1;

const TEMPLATE_KEYS = ["frontHtml", "backHtml", "cardCss"];

/** A file that is JSON but not a design this version of the designer can read. */
export class DesignFormatError extends Error {
  constructor(message) {
    super(message);
    this.name = "DesignFormatError";
  }
}

/**
 * @typedef {{ name: string, frontHtml: string, backHtml: string, cardCss: string }} Design
 */

/**
 * Read a design from parsed JSON.
 * @param {unknown} data
 * @param {{ name?: string }} [options]  name: use this name instead of the file's
 *   (built-in designs are named after their file)
 * @returns {Design}
 * @throws {DesignFormatError}
 */
export function parseDesign(data, { name } = {}) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new DesignFormatError("This file is not a card design.");
  }
  const version = data.formatVersion ?? 0;
  if (!Number.isInteger(version) || version < 0) {
    throw new DesignFormatError(`This file has an invalid format version (${JSON.stringify(data.formatVersion)}).`);
  }
  if (version > FORMAT_VERSION) {
    throw new DesignFormatError(
      `This design was saved by a newer version of the designer (format ${version}; this version reads up to ${FORMAT_VERSION}).`
    );
  }
  if (!TEMPLATE_KEYS.some((k) => k in data)) {
    throw new DesignFormatError("This file is not a card design (it has no frontHtml, backHtml or cardCss).");
  }
  for (const key of [...TEMPLATE_KEYS, "designName"]) {
    if (key in data && typeof data[key] !== "string") {
      throw new DesignFormatError(`This file's "${key}" is not text.`);
    }
  }
  return {
    name: name || data.designName || "Untitled",
    frontHtml: data.frontHtml ?? "",
    backHtml: data.backHtml ?? "",
    cardCss: data.cardCss ?? "",
  };
}

/**
 * The JSON object to save a design as (current version).
 * @param {Design} design
 */
export function serializeDesign({ name, frontHtml, backHtml, cardCss }) {
  return { formatVersion: FORMAT_VERSION, designName: name, frontHtml, backHtml, cardCss };
}
