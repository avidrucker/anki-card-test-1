// Find CSS that some Anki app cannot render, using caniuse data: doiuse for
// whole features, plus VALUE_RULES for the specific values behind caniuse's
// "partial support" marks.
import postcss from "postcss";
import doiuse from "doiuse";
import browserslist from "browserslist";
import { VALUE_RULES } from "./valueRules.js";

const versionsIn = (data) =>
  new Set(Object.entries(data ?? {}).flatMap(([browser, versions]) =>
    Object.keys(versions).map((v) => `${browser} ${v}`)));

/**
 * @typedef {{ id: string, missing: string[], partial: string[] }} TargetGap
 * @typedef {{ feature: string, title: string, line: number, column: number,
 *   targets: TargetGap[], note?: string }} Finding
 *
 * `missing`: browser versions in that target without support for what this CSS
 * uses. `partial`: versions caniuse marks as partly supporting the feature,
 * where no value rule says whether this use is affected; review these by hand.
 *
 * @param {string} css
 * @param {{ id: string, query: string }[]} targets
 * @returns {Promise<Finding[]>}
 */
export async function findUnsupported(css, targets) {
  const browsersByTarget = targets.map((t) => ({ id: t.id, browsers: browserslist(t.query) }));
  const allBrowsers = [...new Set(browsersByTarget.flatMap((t) => t.browsers))];
  const ruledFeatures = new Set(VALUE_RULES.map((r) => r.feature));

  const usages = [];
  const root = postcss.parse(css);
  await postcss([doiuse({ browsers: allBrowsers, onFeatureUsage: (u) => usages.push(u) })])
    .process(root, { from: undefined });

  const findings = usages.map((u) => {
    const missing = versionsIn(u.featureData.missingData);
    // Partial marks for features with value rules are handled by those rules.
    const partial = ruledFeatures.has(u.feature) ? new Set() : versionsIn(u.featureData.partialData);
    return {
      feature: u.feature,
      title: u.featureData.title,
      line: u.usage?.source?.start?.line ?? 0,
      column: u.usage?.source?.start?.column ?? 0,
      targets: gaps(browsersByTarget, missing, partial),
    };
  });

  root.walkDecls((decl) => {
    for (const rule of VALUE_RULES) {
      if (!rule.property.test(decl.prop) || !rule.value.test(decl.value)) continue;
      findings.push({
        feature: rule.feature,
        title: `${decl.prop}: ${decl.value.trim()}`,
        line: decl.source?.start?.line ?? 0,
        column: decl.source?.start?.column ?? 0,
        targets: gaps(browsersByTarget, new Set(browserslist(rule.lackingIn)), new Set()),
        note: rule.note,
      });
    }
  });

  return findings.filter((f) => f.targets.length);
}

function gaps(browsersByTarget, missing, partial) {
  return browsersByTarget
    .map((t) => ({
      id: t.id,
      missing: t.browsers.filter((b) => missing.has(b)),
      partial: t.browsers.filter((b) => partial.has(b)),
    }))
    .filter((t) => t.missing.length || t.partial.length);
}
