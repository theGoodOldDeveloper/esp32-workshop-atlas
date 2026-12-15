import en from "@/i18n/en.json";
import hu from "@/i18n/hu.json";
import type { L10n, Lang } from "./types";

export type DictKey = keyof typeof en;
const dicts: Record<Lang, Record<DictKey, string>> = { en, hu: hu as Record<DictKey, string> };

export const isLang = (x: unknown): x is Lang => x === "en" || x === "hu";

/** t("search.results", { n: 3 }) – {n} placeholders; numbers are formatted for the language. */
export function t(lang: Lang, key: DictKey, vars?: Record<string, string | number>): string {
  let s = dicts[lang][key] ?? dicts.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, typeof v === "number" ? fmtNum(lang, v) : v);
  return s;
}
export const tr = (lang: Lang) => (key: DictKey, vars?: Record<string, string | number>) => t(lang, key, vars);
export const l = (lang: Lang, v: L10n | undefined | null): string => (v ? v[lang] || v.en : "");

/**
 * Language negotiation for a request without a language in the path:
 * saved manual choice (cookie) → Accept-Language with q-weights → English.
 * (In the browser, navigator.languages is used the same way when offline.)
 */
export function negotiate(acceptLanguage: string | null | undefined, saved?: string | null): Lang {
  if (isLang(saved)) return saved;
  return fromLanguageList(parseAcceptLanguage(acceptLanguage ?? ""));
}

export function parseAcceptLanguage(header: string): string[] {
  return header
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(";");
      const qp = params.find((p) => p.trim().startsWith("q="));
      const q = qp ? Number(qp.trim().slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), q: Number.isFinite(q) ? q : 0, i };
    })
    .filter((x) => x.tag && x.tag !== "*" && x.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i)
    .map((x) => x.tag);
}

export function fromLanguageList(tags: readonly string[]): Lang {
  for (const tag of tags) {
    const base = tag.toLowerCase().split("-")[0];
    if (base === "hu") return "hu";
    if (base === "en") return "en";
  }
  return "en";
}

const nf: Record<string, Intl.NumberFormat> = {};
export function fmtNum(lang: Lang, n: number, maxFrac = 3): string {
  const key = `${lang}:${maxFrac}`;
  nf[key] ??= new Intl.NumberFormat(lang === "hu" ? "hu-HU" : "en-GB", { maximumFractionDigits: maxFrac });
  return nf[key].format(n);
}

/** Formats a value with unit: 3.3 → "3.3 V" (en) / "3,3 V" (hu); ranges use an en dash. */
export function fmtVal(lang: Lang, v: number | [number, number], unit?: string): string {
  const one = (x: number) => fmtNum(lang, x);
  const body = Array.isArray(v) ? `${one(v[0])}–${one(v[1])}` : one(v);
  return unit ? `${body} ${unit}` : body;
}

export const otherLang = (lang: Lang): Lang => (lang === "en" ? "hu" : "en");
