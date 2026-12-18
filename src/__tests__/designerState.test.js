import { describe, it, expect } from "vitest";
import {
  designerReducer as reduce, initialState, actions, TAB, SIDE, editorText, toDesign,
} from "../designer/designerState";

const design = { name: "Index Card", frontHtml: "<p>f</p>", backHtml: "<p>b</p>", cardCss: ".a{}" };
const loaded = reduce(initialState, actions.designLoaded(design));

describe("designerReducer — editing", () => {
  it("shows the active tab's text in the editor", () => {
    expect(editorText(loaded)).toBe("<p>b</p>"); // default tab is Back HTML
    expect(editorText(reduce(loaded, actions.tabSelected(TAB.CSS)))).toBe(".a{}");
  });

  it("writes editor changes to the active tab only and marks the design modified", () => {
    const css = reduce(loaded, actions.tabSelected(TAB.CSS));
    const next = reduce(css, actions.editorChanged(".b{}"));
    expect(next.design).toEqual({ ...design, cardCss: ".b{}" });
    expect(next.modified).toBe(true);
  });

  it("does not mark the design modified when the text is unchanged", () => {
    const next = reduce(loaded, actions.editorChanged("<p>b</p>"));
    expect(next).toBe(loaded);
  });

  it("loading a design clears the modified flag unless told otherwise", () => {
    const edited = reduce(loaded, actions.editorChanged("x"));
    expect(reduce(edited, actions.designLoaded(design)).modified).toBe(false);
    expect(reduce(edited, actions.designLoaded(design, { modified: true })).modified).toBe(true);
  });

  it("ignores edits before any design has loaded", () => {
    expect(reduce(initialState, actions.editorChanged("x"))).toBe(initialState);
  });
});

describe("designerReducer — formatting", () => {
  it("applies formatted text to the tab it was started for, even after a tab switch", () => {
    const switched = reduce(loaded, actions.tabSelected(TAB.CSS));
    const next = reduce(switched, actions.formatted(TAB.BACK, "<p>b</p>", "<p>b</p>\n"));
    expect(next.design.backHtml).toBe("<p>b</p>\n");
    expect(next.design.cardCss).toBe(".a{}");
  });

  it("does not mark the design modified (formatting is not a user edit)", () => {
    const next = reduce(loaded, actions.formatted(TAB.BACK, "<p>b</p>", "<p>b</p>\n"));
    expect(next.modified).toBe(false);
  });

  it("keeps an earlier user edit's modified flag", () => {
    const edited = reduce(loaded, actions.editorChanged("<p>x</p>"));
    expect(reduce(edited, actions.formatted(TAB.BACK, "<p>x</p>", "<p>x</p>\n")).modified).toBe(true);
  });

  it("drops a stale format result if the text changed meanwhile", () => {
    const edited = reduce(loaded, actions.editorChanged("<p>new</p>"));
    expect(reduce(edited, actions.formatted(TAB.BACK, "<p>b</p>", "<p>b</p>\n"))).toBe(edited);
  });
});

describe("designerReducer — tabs and sides stay coupled", () => {
  it("Front HTML tab shows the front; Back HTML tab shows the back", () => {
    expect(reduce(loaded, actions.tabSelected(TAB.FRONT)).viewSide).toBe(SIDE.FRONT);
    const back = reduce(reduce(loaded, actions.tabSelected(TAB.FRONT)), actions.tabSelected(TAB.BACK));
    expect(back.viewSide).toBe(SIDE.BACK);
  });

  it("CSS tab keeps whichever side is showing", () => {
    const front = reduce(loaded, actions.sideSelected(SIDE.FRONT));
    expect(reduce(front, actions.tabSelected(TAB.CSS)).viewSide).toBe(SIDE.FRONT);
  });

  it("choosing a side opens that side's HTML", () => {
    expect(reduce(loaded, actions.sideSelected(SIDE.FRONT)).activeTab).toBe(TAB.FRONT);
  });

  it("loading another design keeps the tab and side (issue 13)", () => {
    const front = reduce(loaded, actions.sideSelected(SIDE.FRONT));
    const next = reduce(front, actions.designLoaded({ ...design, name: "Other" }));
    expect([next.activeTab, next.viewSide]).toEqual([TAB.FRONT, SIDE.FRONT]);
  });

  it("ignores unknown tabs and sides", () => {
    expect(reduce(loaded, actions.tabSelected("nope"))).toBe(loaded);
    expect(reduce(loaded, actions.sideSelected("nope"))).toBe(loaded);
  });
});

describe("designerReducer — renaming and restoring", () => {
  it("trims names and falls back to Untitled", () => {
    expect(reduce(loaded, actions.renamed("  Mine  ")).design.name).toBe("Mine");
    expect(reduce(loaded, actions.renamed("   ")).design.name).toBe("Untitled");
  });

  it("restores valid UI state, including card index 0", () => {
    const next = reduce(loaded, actions.uiRestored({ activeTab: TAB.CSS, viewSide: SIDE.FRONT, cardIndex: 0 }));
    expect([next.activeTab, next.viewSide, next.cardIndex]).toEqual([TAB.CSS, SIDE.FRONT, 0]);
  });

  it("keeps defaults for missing or invalid restored values", () => {
    const next = reduce(loaded, actions.uiRestored({ activeTab: null, viewSide: "x", cardIndex: null }));
    expect([next.activeTab, next.viewSide, next.cardIndex]).toEqual([TAB.BACK, SIDE.BACK, 1]);
  });
});

describe("designerReducer — editor document (no stale text pushed while typing)", () => {
  it("typing does not change what the editor is told to show", () => {
    const next = reduce(reduce(loaded, actions.editorChanged("<p>1</p>")), actions.editorChanged("<p>12</p>"));
    expect(next.editor).toBe(loaded.editor);
    expect(editorText(next)).toBe("<p>12</p>"); // ...while the design itself is up to date
  });

  it("loading a design, switching tab or side, and formatting the active tab update it", () => {
    expect(loaded.editor).toEqual({ version: 1, text: "<p>b</p>" });
    const css = reduce(loaded, actions.tabSelected(TAB.CSS));
    expect(css.editor).toEqual({ version: 2, text: ".a{}" });
    const front = reduce(css, actions.sideSelected(SIDE.FRONT));
    expect(front.editor).toEqual({ version: 3, text: "<p>f</p>" });
    const formatted = reduce(front, actions.formatted(TAB.FRONT, "<p>f</p>", "<p>f</p>\n"));
    expect(formatted.editor).toEqual({ version: 4, text: "<p>f</p>\n" });
  });

  it("reloading the same design after edits still resets the editor", () => {
    const edited = reduce(loaded, actions.editorChanged("<p>x</p>"));
    const reloaded = reduce(edited, actions.designLoaded(design));
    expect(reloaded.editor.version).toBeGreaterThan(edited.editor.version);
    expect(reloaded.editor.text).toBe("<p>b</p>");
  });

  it("formatting another tab, or re-selecting the current tab, leaves the editor alone", () => {
    expect(reduce(loaded, actions.formatted(TAB.CSS, ".a{}", ".a {\n}\n")).editor).toBe(loaded.editor);
    expect(reduce(loaded, actions.tabSelected(TAB.BACK))).toBe(loaded);
  });
});

describe("toDesign", () => {
  it("fills missing fields and names", () => {
    expect(toDesign({}, undefined)).toEqual({ name: "Untitled", frontHtml: "", backHtml: "", cardCss: "" });
    expect(toDesign({ designName: "From File" }).name).toBe("From File");
    expect(toDesign({ designName: "From File" }, "Explicit").name).toBe("Explicit");
  });
});
