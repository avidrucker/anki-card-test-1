import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { designFiles, DEFAULT_DESIGN_FILE, findDesignFile } from "../designer/builtInDesigns";

describe("built-in designs", () => {
  it("are exactly the JSON files in public/ except the sample data", () => {
    const onDisk = readdirSync("public").filter((f) => f.endsWith(".json") && f !== "dummy_card_data.json");
    expect([...designFiles].sort()).toEqual(onDisk.sort());
    expect(designFiles.length).toBeGreaterThan(20);
  });

  it("include the default design", () => {
    expect(designFiles).toContain(DEFAULT_DESIGN_FILE);
  });

  it("are found by display name", () => {
    expect(findDesignFile("Index Card")).toBe("Index Card.json");
    expect(findDesignFile("No Such Design")).toBe(null);
  });
});
