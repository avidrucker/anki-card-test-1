// The designer's connections to the browser: network, files, clipboard and
// the code formatter. Components and the designer logic call these through
// the functions below, so the logic itself can be tested without a browser.

/** Fetch and parse a JSON file (relative to the app's base URL). */
export async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

/** Ask the user for a file; resolves with its text, or null if none was chosen. */
export function pickTextFile(accept = ".json,application/json") {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) resolve(null);
      else file.text().then(resolve, () => resolve(null));
    };
    input.click();
  });
}

/** Offer text to the user as a file download. */
export function downloadTextFile(filename, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a); // required for Firefox
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Copy text to the clipboard. */
export const copyText = (text) => navigator.clipboard.writeText(text);

/**
 * Format HTML or CSS with Prettier. Prettier (~110 KB gzipped) is only needed
 * when an editor loses focus, so it is downloaded then, not with the app.
 * @param {string} text
 * @param {"html" | "css"} language
 */
export async function formatCode(text, language) {
  const [{ default: prettier }, { default: plugin }] = await Promise.all([
    import("prettier/standalone"),
    language === "css" ? import("prettier/plugins/postcss") : import("prettier/plugins/html"),
  ]);
  return prettier.format(text, { parser: language, plugins: [plugin], tabWidth: 2, useTabs: false });
}
