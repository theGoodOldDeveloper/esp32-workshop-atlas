/**
 * Language-neutral normalisation used by the index, the query parser, synonyms and tasks:
 * lower case, no diacritics, subscripts/superscripts to digits (CO₂ → co2, I²C → i2c),
 * decimal comma to dot (3,3 V → 3.3v), 3V3 → 3.3v, hyphens/spaces between a part-number prefix and
 * its digits removed (BME-280, bme 280 → bme280).
 */
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const UNITS = "v|mv|ma|ua|µa|w|mw|hz|khz|mhz|ghz|ppm|ppb|lux|lx|°c|kω|ω|ohm|mm|cm|ms|kbps|mbps|db|nm";
const UNIT_RE = new RegExp(String.raw`(?<![a-z0-9.])(\d+(?:\.\d+)?)\s+(?=(?:${UNITS})(?![a-z0-9]))`, "g");

export function norm(input: string): string {
  let s = input;
  s = s.replace(/[₀-₉]/g, (c) => String(SUB.indexOf(c))).replace(/[⁰¹²³⁴-⁹]/g, (c) => String(SUP.indexOf(c)));
  s = s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  s = s.replace(/[’'`´]/g, "").replace(/[–—]/g, "-");
  s = s.replace(/(\d),(\d)/g, "$1.$2"); // decimal comma
  s = s.replace(/(?<![a-z0-9])(\d)v(\d)(?![a-z0-9])/g, "$1.$2v"); // 3v3 → 3.3v
  s = s.replace(/[_/\\|;:!?()[\]{}"<>*=+#~^]+/g, " ");
  s = s.replace(/(?<=[a-z0-9])-(?=[a-z0-9])/g, " ");
  s = s.replace(UNIT_RE, "$1"); // 3.3 v → 3.3v
  s = s.replace(/(?<![a-z0-9])([a-z]{2,6})\s+(\d{2,5}[a-z]?)(?![a-z0-9])/g, "$1$2"); // bme 280 → bme280
  s = s.replace(/[,.](?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
  return s;
}

/** Tokens of a normalised string. Keeps dots inside numbers (3.3v, pm2.5) and 0x addresses. */
export function tokenize(input: string): string[] {
  return norm(input).split(/[\s,]+/).map((t) => t.replace(/^\.+|\.+$/g, "")).filter(Boolean);
}

/** Phrase match on word boundaries of an already normalised text. prefix: allow suffixes (Hungarian inflection). */
export function phraseIndex(text: string, phrase: string, prefix = false): number {
  if (!phrase) return -1;
  let from = 0;
  for (;;) {
    const i = text.indexOf(phrase, from);
    if (i < 0) return -1;
    const before = i === 0 || text[i - 1] === " ";
    const endChar = text[i + phrase.length];
    const after = endChar === undefined || endChar === " " || (prefix && /[a-z]/.test(endChar));
    if (before && after) return i;
    from = i + 1;
  }
}

/** Removes a matched phrase (whole words, including an inflection suffix) from a normalised text. */
export function removePhrase(text: string, phrase: string, prefix = false): string {
  const i = phraseIndex(text, phrase, prefix);
  if (i < 0) return text;
  let end = i + phrase.length;
  if (prefix) while (end < text.length && text[end] !== " ") end++;
  return (text.slice(0, i) + text.slice(end)).replace(/\s+/g, " ").trim();
}

/** Compact form for exact part-number comparison: "BME-280" → "bme280", "SCD40 / SCD41" → "scd40scd41". */
export const compact = (s: string) => norm(s).replace(/[\s.]/g, "");
