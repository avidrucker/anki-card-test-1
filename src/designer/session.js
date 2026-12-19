// Saving and restoring the designer session in Web Storage (localStorage).
//
// GitHub Pages serves every project of a user from one origin
// (avidrucker.github.io), and so from one localStorage. Keys are therefore
// prefixed with the app's name. Versions before 2026-12 used the bare names;
// migrateLegacySession copies those across once.

export const KEY_PREFIX = "ankiCardDesigner.";

const LEGACY_KEYS = {
  name: "designName",
  frontHtml: "frontHtml",
  backHtml: "backHtml",
  cardCss: "cardCss",
  modified: "designModified",
  activeTab: "activeTab",
  viewSide: "viewSide",
  cardIndex: "cardIndex",
};

const KEYS = Object.fromEntries(Object.entries(LEGACY_KEYS).map(([k, v]) => [k, KEY_PREFIX + v]));

/**
 * Copy a session saved under the old, unprefixed keys to the prefixed keys,
 * if there is one and nothing has been saved under the new keys yet. The old
 * keys are left in place: their generic names (activeTab, cardIndex, ...)
 * could belong to another app on the same origin.
 * @param {Pick<Storage, "getItem" | "setItem">} storage
 * @returns {boolean} whether a session was migrated
 */
export function migrateLegacySession(storage) {
  if (storage.getItem(KEYS.name) !== null || storage.getItem(LEGACY_KEYS.name) === null) return false;
  for (const key of Object.keys(LEGACY_KEYS)) {
    const value = storage.getItem(LEGACY_KEYS[key]);
    if (value !== null) storage.setItem(KEYS[key], value);
  }
  return true;
}

/** Parse a stored card index; null if absent or invalid ("0" is valid). */
export function parseCardIndex(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/**
 * Read a saved session.
 * @param {Pick<Storage, "getItem">} storage
 */
export function loadSession(storage) {
  const get = (key) => storage.getItem(KEYS[key]);
  const name = get("name");
  const hasContent = ["frontHtml", "backHtml", "cardCss"].every((k) => get(k) !== null);
  return {
    name,
    design: name && hasContent
      ? { name, frontHtml: get("frontHtml"), backHtml: get("backHtml"), cardCss: get("cardCss") }
      : null,
    modified: get("modified") === "true",
    ui: {
      activeTab: get("activeTab"),
      viewSide: get("viewSide"),
      cardIndex: parseCardIndex(get("cardIndex")),
    },
  };
}

/**
 * Save the designer state.
 * @param {Pick<Storage, "setItem">} storage
 */
export function saveSession(storage, state) {
  if (!state.design) return;
  const set = (key, value) => storage.setItem(KEYS[key], String(value));
  set("name", state.design.name);
  set("frontHtml", state.design.frontHtml);
  set("backHtml", state.design.backHtml);
  set("cardCss", state.design.cardCss);
  set("modified", state.modified);
  set("activeTab", state.activeTab);
  set("viewSide", state.viewSide);
  set("cardIndex", state.cardIndex);
}

/**
 * Decide where the starting design comes from.
 * A built-in design the user has not edited is reloaded from its file, so
 * improvements to built-in themes reach returning users. Anything edited or
 * imported is restored from storage, so the user's work is never discarded.
 * @returns {{ source: "session" } | { source: "catalog", file: string } | { source: "default" }}
 */
export function chooseStartingDesign(session, findCatalogFile) {
  const file = session.name ? findCatalogFile(session.name) : null;
  if (session.design && (session.modified || !file)) return { source: "session" };
  if (file) return { source: "catalog", file };
  return { source: "default" };
}
