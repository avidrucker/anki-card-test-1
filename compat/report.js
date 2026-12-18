// Sort findings into errors (unsupported, not accepted), accepted gaps and
// warnings (partial support to review by hand).

const isAccepted = (accepted, theme, feature, target) =>
  accepted.find((a) => (a.theme === "*" || a.theme === theme) && a.feature === feature && a.target === target);

/**
 * @param {string} theme
 * @param {import("./checkCss.js").Finding[]} findings
 * @param {{ theme: string, feature: string, target: string, reason: string }[]} accepted
 */
export function classify(theme, findings, accepted) {
  const errors = [], known = [], warnings = [];
  for (const f of findings) {
    for (const t of f.targets) {
      const entry = { theme, feature: f.feature, title: f.title, line: f.line, target: t.id, note: f.note };
      if (t.missing.length) {
        const ok = isAccepted(accepted, theme, f.feature, t.id);
        (ok ? known : errors).push({ ...entry, browsers: t.missing, reason: ok?.reason });
      }
      if (t.partial.length) warnings.push({ ...entry, browsers: t.partial });
    }
  }
  return { errors, known, warnings };
}

/** "ios_saf 27.3, …, ios_saf 15.2-15.3" → "ios_saf 15.2-15.3 – 27.3" */
export function versionRange(browsers) {
  if (browsers.length === 1) return browsers[0];
  const [name] = browsers[0].split(" ");
  const versions = browsers.map((b) => b.split(" ")[1]);
  return `${name} ${versions.at(-1)} – ${versions[0]}`;
}
