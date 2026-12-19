import { describe, it, expect } from "vitest";
import { createDesignCatalog } from "../designer/catalog";

const setup = (files = ["a.json", "b.json", "c.json"]) => {
  const requests = [];
  const fetchJson = (f) => { requests.push(f); return f === "bad.json" ? Promise.reject(new Error("404")) : Promise.resolve({ f }); };
  const idle = [];
  const catalog = createDesignCatalog(files, fetchJson, { whenIdle: (fn) => idle.push(fn) });
  const runIdle = async () => { while (idle.length) { idle.shift()(); await new Promise((r) => setTimeout(r)); } };
  return { catalog, requests, runIdle };
};

describe("createDesignCatalog", () => {
  it("fetches a design once however often it is loaded", async () => {
    const { catalog, requests } = setup();
    await catalog.load("a.json");
    await catalog.load("a.json");
    expect(requests).toEqual(["a.json"]);
  });

  it("prefetches only the designs not yet fetched, when idle", async () => {
    const { catalog, requests, runIdle } = setup();
    await catalog.load("b.json");
    catalog.prefetchAll();
    expect(requests, "nothing before idle").toEqual(["b.json"]);
    await runIdle();
    expect(requests).toEqual(["b.json", "a.json", "c.json"]);
    await catalog.load("c.json");
    expect(requests.length, "loading a prefetched design fetches nothing").toBe(3);
  });

  it("retries a design whose fetch failed", async () => {
    const { catalog, requests } = setup(["bad.json"]);
    await expect(catalog.load("bad.json")).rejects.toThrow("404");
    await expect(catalog.load("bad.json")).rejects.toThrow("404");
    expect(requests).toEqual(["bad.json", "bad.json"]);
  });
});
