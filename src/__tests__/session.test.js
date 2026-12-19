import { describe, it, expect } from "vitest";
import { loadSession, saveSession, parseCardIndex, chooseStartingDesign, migrateLegacySession, KEY_PREFIX } from "../designer/session";

const memoryStorage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};

describe("parseCardIndex", () => {
  it("keeps 0 (the old `parseInt(x) || 1` turned a saved 0 into 1)", () => {
    expect(parseCardIndex("0")).toBe(0);
  });
  it("parses other indexes and rejects junk", () => {
    expect(parseCardIndex("3")).toBe(3);
    expect(parseCardIndex(null)).toBe(null);
    expect(parseCardIndex("")).toBe(null);
    expect(parseCardIndex("abc")).toBe(null);
    expect(parseCardIndex("-1")).toBe(null);
    expect(parseCardIndex("1.5")).toBe(null);
  });
});

describe("saveSession / loadSession", () => {
  const state = {
    design: { name: "Mine", frontHtml: "f", backHtml: "b", cardCss: "c" },
    modified: true, activeTab: "cardCss", viewSide: "front", cardIndex: 0,
  };

  it("round-trips the state", () => {
    const storage = memoryStorage();
    saveSession(storage, state);
    expect(loadSession(storage)).toEqual({
      name: "Mine",
      design: state.design,
      modified: true,
      ui: { activeTab: "cardCss", viewSide: "front", cardIndex: 0 },
    });
  });

  it("does not write before a design has loaded", () => {
    const storage = memoryStorage();
    saveSession(storage, { ...state, design: null });
    expect(storage.map.size).toBe(0);
  });

  it("reads sessions saved by older versions (no designModified key)", () => {
    const storage = memoryStorage({ designName: "Index Card", frontHtml: "f", backHtml: "b", cardCss: "c" });
    migrateLegacySession(storage);
    const s = loadSession(storage);
    expect(s.modified).toBe(false);
    expect(s.design).toEqual({ name: "Index Card", frontHtml: "f", backHtml: "b", cardCss: "c" });
  });

  it("keeps empty-string content (an empty design is still a design)", () => {
    const s = loadSession(memoryStorage({ [`${KEY_PREFIX}designName`]: "Blank", [`${KEY_PREFIX}frontHtml`]: "", [`${KEY_PREFIX}backHtml`]: "", [`${KEY_PREFIX}cardCss`]: "" }));
    expect(s.design).toEqual({ name: "Blank", frontHtml: "", backHtml: "", cardCss: "" });
  });
});

describe("chooseStartingDesign", () => {
  const catalog = (name) => (name === "Index Card" ? "Index Card.json" : null);
  const session = (over) => ({ name: null, design: null, modified: false, ui: {}, ...over });
  const d = (name) => ({ name, frontHtml: "f", backHtml: "b", cardCss: "c" });

  it("restores an edited built-in design from the session (bug 5)", () => {
    expect(chooseStartingDesign(session({ name: "Index Card", design: d("Index Card"), modified: true }), catalog))
      .toEqual({ source: "session" });
  });
  it("reloads an unedited built-in design from its file", () => {
    expect(chooseStartingDesign(session({ name: "Index Card", design: d("Index Card") }), catalog))
      .toEqual({ source: "catalog", file: "Index Card.json" });
  });
  it("restores an imported or renamed design from the session", () => {
    expect(chooseStartingDesign(session({ name: "Mine", design: d("Mine") }), catalog)).toEqual({ source: "session" });
  });
  it("loads a built-in design by name even if its saved content is incomplete", () => {
    expect(chooseStartingDesign(session({ name: "Index Card" }), catalog))
      .toEqual({ source: "catalog", file: "Index Card.json" });
  });
  it("falls back to the default design", () => {
    expect(chooseStartingDesign(session(), catalog)).toEqual({ source: "default" });
  });
});

describe("storage keys", () => {
  const state = {
    design: { name: "Mine", frontHtml: "f", backHtml: "b", cardCss: "c" },
    modified: true, activeTab: "cardCss", viewSide: "back", cardIndex: 2,
  };
  const legacy = { designName: "Old", frontHtml: "of", backHtml: "ob", cardCss: "oc", designModified: "true", activeTab: "backHtml", viewSide: "back", cardIndex: "3" };

  it("writes only prefixed keys", () => {
    const storage = memoryStorage();
    saveSession(storage, state);
    const keys = [...storage.map.keys()];
    expect(keys.length).toBe(8);
    expect(keys.filter((k) => !k.startsWith(KEY_PREFIX))).toEqual([]);
  });

  it("does not read another app's bare keys as a session", () => {
    const storage = memoryStorage({ activeTab: "settings", cardIndex: "7" });
    expect(loadSession(storage).ui).toEqual({ activeTab: null, viewSide: null, cardIndex: null });
  });

  it("migrates a session saved under the old keys, leaving them in place", () => {
    const storage = memoryStorage(legacy);
    expect(migrateLegacySession(storage)).toBe(true);
    expect(loadSession(storage)).toEqual({
      name: "Old",
      design: { name: "Old", frontHtml: "of", backHtml: "ob", cardCss: "oc" },
      modified: true,
      ui: { activeTab: "backHtml", viewSide: "back", cardIndex: 3 },
    });
    for (const [k, v] of Object.entries(legacy)) expect(storage.getItem(k)).toBe(v);
  });

  it("control: without migration the old session is not seen", () => {
    expect(loadSession(memoryStorage(legacy)).design).toBe(null);
  });

  it("does not overwrite a newer session, and does nothing without an old one", () => {
    const storage = memoryStorage(legacy);
    saveSession(storage, state);
    expect(migrateLegacySession(storage)).toBe(false);
    expect(loadSession(storage).name).toBe("Mine");
    expect(migrateLegacySession(memoryStorage({ activeTab: "x" }))).toBe(false);
  });
});
