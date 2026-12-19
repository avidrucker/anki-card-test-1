import { describe, it, expect } from "vitest";
import { formatDesignName, nextCardIndex, prevCardIndex } from "../cardUtils";

// ---------------------------------------------------------------------------
// formatDesignName
// ---------------------------------------------------------------------------

describe("formatDesignName", () => {
  it("strips a .json suffix", () => {
    expect(formatDesignName("Index Card.json")).toBe("Index Card");
  });

  it("leaves a name without .json unchanged", () => {
    expect(formatDesignName("Index Card")).toBe("Index Card");
  });

  it("strips only a trailing .json", () => {
    expect(formatDesignName("foo.json.json")).toBe("foo.json");
    expect(formatDesignName("my.json notes")).toBe("my.json notes");
  });

  it("handles an empty string", () => {
    expect(formatDesignName("")).toBe("");
  });
});

// ---------------------------------------------------------------------------
// nextCardIndex / prevCardIndex
// ---------------------------------------------------------------------------

describe("nextCardIndex", () => {
  it("advances by one normally", () => {
    expect(nextCardIndex(0, 5)).toBe(1);
    expect(nextCardIndex(3, 5)).toBe(4);
  });

  it("wraps from the last card back to 0", () => {
    expect(nextCardIndex(4, 5)).toBe(0);
  });

  it("wraps correctly for a single-card deck", () => {
    expect(nextCardIndex(0, 1)).toBe(0);
  });
});

describe("prevCardIndex", () => {
  it("goes back by one normally", () => {
    expect(prevCardIndex(3, 5)).toBe(2);
    expect(prevCardIndex(1, 5)).toBe(0);
  });

  it("wraps from 0 to the last card", () => {
    expect(prevCardIndex(0, 5)).toBe(4);
  });

  it("wraps correctly for a single-card deck", () => {
    expect(prevCardIndex(0, 1)).toBe(0);
  });
});
