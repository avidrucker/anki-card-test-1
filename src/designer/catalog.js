// The built-in designs: their files, and loading them.
//
// A design is fetched at most once per page load. After the first design
// has loaded, the rest are prefetched when the browser is idle, so switching
// design does not wait for the network. (Each file is a few KB.)

/**
 * @param {string[]} files  design JSON files, relative to the app's base URL
 * @param {(url: string) => Promise<any>} fetchJson
 * @param {{ whenIdle?: (fn: () => void) => void }} [options]
 */
export function createDesignCatalog(files, fetchJson, { whenIdle = defaultWhenIdle } = {}) {
  const cache = new Map();
  const load = (file) => {
    if (!cache.has(file)) {
      const request = fetchJson(file);
      cache.set(file, request);
      request.catch(() => cache.delete(file)); // let a failed load be retried
    }
    return cache.get(file);
  };
  return {
    files,
    load,
    /** Fetch every design not yet fetched, one at a time, when idle. */
    prefetchAll() {
      const queue = files.filter((f) => !cache.has(f));
      const next = () => {
        const file = queue.shift();
        if (!file) return;
        load(file).catch(() => {}).finally(() => whenIdle(next));
      };
      whenIdle(next);
    },
  };
}

function defaultWhenIdle(fn) {
  if (typeof requestIdleCallback === "function") requestIdleCallback(fn, { timeout: 2000 });
  else setTimeout(fn, 200);
}
