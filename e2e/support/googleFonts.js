// Parse Google Fonts CSS2 API URLs into the font faces they request.
// https://developers.google.com/fonts/docs/css2

/**
 * "Courier Prime:ital,wght@0,400;1,700" → { family, faces: [{style, weight}] }
 * @returns {{ family: string, faces: { style: "normal" | "italic", weight: number }[] }}
 */
export function parseFamilySpec(spec) {
  const [family, axesPart] = spec.split(":");
  if (!axesPart) return { family, faces: [{ style: "normal", weight: 400 }] };
  const [axesNames, tuplesPart] = axesPart.split("@");
  const axes = axesNames.split(",");
  const faces = tuplesPart.split(";").map((tuple) => {
    const values = tuple.split(",");
    const get = (axis, fallback) => (axes.includes(axis) ? values[axes.indexOf(axis)] : fallback);
    return {
      style: get("ital", "0") === "1" ? "italic" : "normal",
      weight: Number(get("wght", "400")),
    };
  });
  return { family, faces };
}

/** All font faces requested by a css2 URL (one or more `family` params). */
export function parseCss2Url(url) {
  return new URL(url).searchParams.getAll("family").map(parseFamilySpec);
}

/** "M PLUS Rounded 1c" → "m-plus-rounded-1c" (the @fontsource package name). */
export const fontsourceId = (family) => family.toLowerCase().replace(/\s+/g, "-");
