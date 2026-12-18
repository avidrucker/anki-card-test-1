// Saving and restoring the designer session in Web Storage (localStorage).
// Key names are unchanged from earlier versions, so existing sessions load.

const KEYS = {
  name: "designName",
  frontHtml: "frontHtml",
  backHtml: "backHtml",
  cardCss: "cardCss",
  modified: "designModified",
  activeTab: "activeTab",
  viewSide: "viewSide",
  cardIndex: "cardIndex",
};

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
