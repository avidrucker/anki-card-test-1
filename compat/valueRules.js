// Value-level gaps that caniuse marks only as "partial support" for a whole
// feature. Each rule turns a partial mark into a precise finding when the CSS
// uses the unsupported value, and replaces doiuse's vaguer partial warning for
// that feature. Ranges and notes come from caniuse (caniuse-db 1.0.30001835,
// checked 2026-12-17); update them with the caniuse data.

export const VALUE_RULES = [
  {
    feature: "background-attachment",
    property: /^background(-attachment)?$/,
    value: /\bfixed\b/,
    lackingIn: "ios_saf >= 1",
    note: "iOS Safari recognizes `fixed` but it has no effect (caniuse background-attachment note 6).",
  },
  {
    feature: "css-mixblendmode",
    property: /^mix-blend-mode$/,
    value: /^\s*(hue|saturation|color|luminosity)\s*$/,
    lackingIn: "safari >= 1, ios_saf >= 1",
    note: "Safari does not support the hue, saturation, color and luminosity blend modes (caniuse css-mixblendmode note 2).",
  },
  {
    feature: "css-overflow",
    property: /^overflow(-x|-y|-block|-inline)?$/,
    value: /\bclip\b/,
    lackingIn: "ios_saf < 16",
    note: "iOS Safari before 16 does not support `overflow: clip` (caniuse css-overflow note 2).",
  },
  {
    feature: "css-appearance",
    property: /^(-webkit-)?appearance$/,
    value: /^\s*auto\s*$/,
    lackingIn: "ios_saf < 15.4",
    note: "iOS Safari before 15.4 supports only `appearance: none` (caniuse css-appearance note 1).",
  },
];
