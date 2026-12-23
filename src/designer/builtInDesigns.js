// The designs that ship with the designer: every JSON file in public/
// except the sample data (listed at build time; see vite.config.js).
import { designFiles } from "virtual:design-catalog";
import { formatDesignName } from "../cardUtils";

export { designFiles };

/** Shown to a first-time visitor. */
export const DEFAULT_DESIGN_FILE = "8 Bit Console.json";

/** "Index Card" -> "Index Card.json", or null if there is no such built-in design. */
export const findDesignFile = (name) => designFiles.find((f) => formatDesignName(f) === name) || null;
