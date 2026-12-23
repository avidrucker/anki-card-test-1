// Designer state: the design being edited plus the editor/preview UI state.
// A pure reducer: the single source of truth for the editor text, the preview
// and persistence. There is no second copy of the editor text to keep in sync.

export const TAB = { FRONT: "frontHtml", BACK: "backHtml", CSS: "cardCss" };
export const SIDE = { FRONT: "front", BACK: "back" };
export const DEFAULT_CARD_INDEX = 1; // first real card; index 0 shows the raw {{placeholders}}

/** @typedef {{ name: string, frontHtml: string, backHtml: string, cardCss: string }} Design */

export const initialState = {
  /** @type {Design | null} null until the first design has loaded */
  design: null,
  /** true once the user has edited the loaded design (edits are then kept across reloads) */
  modified: false,
  activeTab: TAB.BACK,
  viewSide: SIDE.BACK,
  cardIndex: DEFAULT_CARD_INDEX,
  /**
   * What the editor should display, changed only when the app (not the user)
   * changes the text: loading a design, switching tabs, formatting. While the
   * user types, the editor owns its document and this stays put, so a
   * re-render can never push an older text back into it.
   */
  editor: { version: 0, text: "" },
  /** Counts designs loaded; the preview treats a new value as a new design. */
  loadId: 0,
};

export const actions = {
  /** A design was loaded from the catalog, a file or a saved session. */
  designLoaded: (design, { modified = false } = {}) => ({ type: "designLoaded", design, modified }),
  /** UI state restored from a saved session. */
  uiRestored: ({ activeTab, viewSide, cardIndex }) => ({ type: "uiRestored", activeTab, viewSide, cardIndex }),
  /** The user changed the text of the active editor tab. */
  editorChanged: (text) => ({ type: "editorChanged", text }),
  /** Formatting finished for `tab`; applied only if its text is still `from`. */
  formatted: (tab, from, to) => ({ type: "formatted", tab, from, to }),
  renamed: (name) => ({ type: "renamed", name }),
  tabSelected: (tab) => ({ type: "tabSelected", tab }),
  sideSelected: (side) => ({ type: "sideSelected", side }),
  cardSelected: (cardIndex) => ({ type: "cardSelected", cardIndex }),
};

const DESIGN_FIELDS = [TAB.FRONT, TAB.BACK, TAB.CSS];
const isTab = (t) => DESIGN_FIELDS.includes(t);
const isSide = (s) => s === SIDE.FRONT || s === SIDE.BACK;

/** Normalise a design from any source (catalog JSON, imported file, storage). */
export function toDesign(data, name) {
  return {
    name: name || data?.designName || "Untitled",
    frontHtml: data?.frontHtml || "",
    backHtml: data?.backHtml || "",
    cardCss: data?.cardCss || "",
  };
}

/** Point the editor at the current text (an app-driven change). */
const reseed = (state) => ({ ...state, editor: { version: state.editor.version + 1, text: editorText(state) } });

function editText(state, tab, text) {
  if (!state.design || state.design[tab] === text) return state;
  return { ...state, design: { ...state.design, [tab]: text }, modified: true };
}

export function designerReducer(state, action) {
  switch (action.type) {
    case "designLoaded":
      return reseed({ ...state, design: action.design, modified: action.modified, loadId: state.loadId + 1 });

    case "uiRestored":
      return reseed({
        ...state,
        activeTab: isTab(action.activeTab) ? action.activeTab : state.activeTab,
        viewSide: isSide(action.viewSide) ? action.viewSide : state.viewSide,
        cardIndex: Number.isInteger(action.cardIndex) && action.cardIndex >= 0
          ? action.cardIndex : state.cardIndex,
      });

    case "editorChanged":
      return editText(state, state.activeTab, action.text);

    case "formatted":
      // Formatting alone is not a user edit: it must not stop an untouched
      // built-in design from being refreshed from its file on the next visit.
      if (!state.design || state.design[action.tab] !== action.from) return state;
      if (action.from === action.to) return state;
      {
        const next = { ...state, design: { ...state.design, [action.tab]: action.to } };
        return action.tab === state.activeTab ? reseed(next) : next;
      }

    case "renamed": {
      if (!state.design) return state;
      const name = action.name.trim() || "Untitled";
      if (name === state.design.name) return state;
      return { ...state, design: { ...state.design, name }, modified: true };
    }

    case "tabSelected": {
      if (!isTab(action.tab)) return state;
      const viewSide = action.tab === TAB.FRONT ? SIDE.FRONT
        : action.tab === TAB.BACK ? SIDE.BACK : state.viewSide;
      if (action.tab === state.activeTab && viewSide === state.viewSide) return state;
      return reseed({ ...state, activeTab: action.tab, viewSide });
    }

    case "sideSelected":
      if (!isSide(action.side)) return state;
      {
        const activeTab = action.side === SIDE.FRONT ? TAB.FRONT : TAB.BACK;
        if (activeTab === state.activeTab && action.side === state.viewSide) return state;
        return reseed({ ...state, viewSide: action.side, activeTab });
      }

    case "cardSelected":
      return { ...state, cardIndex: action.cardIndex };

    default:
      return state;
  }
}

/** The current text of the active tab. */
export const editorText = (state) => state.design?.[state.activeTab] ?? "";
