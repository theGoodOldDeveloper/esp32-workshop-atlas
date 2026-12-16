/**
 * Boards and displays: facets, shareable URL filters and the hardware search.
 * Pure functions, shared by the server pages, the client explorers and the tests.
 *
 * Search normalisation (edition 2 brief): Hungarian accents, decimal comma, quotes and inch marks,
 * ×, hyphens and spaces, vendor codes. Exact part numbers and publication codes come first; a trailing
 * B/R/C of a code is significant ("7B" never matches "7", "4" never matches "4B").
 */
import type { BoardLite, DisplayLite } from "./types";
import { norm } from "./normalize";

export type Facet = { key: string; label: string; values: (x: never) => string[] };
export const UNKNOWN = "?";

/* ------------------------------------------------------------------ tokens */

const HU_WORDS: Record<string, string> = {
  erinto: "touch", erintos: "touch", erintokepernyo: "touch", erintokijelzo: "touch",
  kijelzo: "display", kijelzos: "display", kepernyo: "display",
  forgogomb: "encoder", forgatogomb: "encoder", tekero: "encoder", gomb: "button",
  kerek: "round", akku: "battery", akkumulator: "battery", akkus: "battery", elem: "battery",
  kamera: "camera", hang: "audio", mikrofon: "mic", hangszoro: "speaker",
  szines: "color", tinta: "epaper", eink: "epaper", epapir: "epaper",
  halozat: "ethernet", vezetekes: "ethernet",
};
const EN_ALIAS: Record<string, string> = {
  touchscreen: "touch", screen: "display", lcd: "display", knob: "encoder", rotary: "encoder", dial: "encoder",
  "e-paper": "epaper", "e-ink": "epaper", eink: "epaper", poe: "poe", lan: "ethernet", eth: "ethernet",
};

const STOP = new Set(["a", "az", "the", "es", "and", "for", "with", "egy", "of", "inch", "in", "col", "hoz", "hez", "kell", "need"]);

/** Query normaliser for hardware: "1,47″" → "1.47in", "5 col" → "5in", "1024×600" → "1024x600". */
export function hwNorm(q: string): string {
  let s = q.replace(/[″”“"]/g, " in ").replace(/(\d)\s*(?:-?\s*inch(?:es)?|-?\s*col(?:os)?|hüvelyk(?:es)?|zoll)\b/gi, "$1 in ");
  s = s.replace(/(\d)\s*[×xX*]\s*(\d)/g, "$1x$2");
  s = norm(s);
  s = s.replace(/(\d(?:\.\d+)?)\s+in\b/g, "$1in").replace(/\b(\d+)\s*x\s*(\d+)\b/g, "$1x$2");
  return s;
}

export function hwTokens(q: string): string[] {
  return hwNorm(q)
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => HU_WORDS[t] ?? EN_ALIAS[t] ?? t)
    .filter((t) => !STOP.has(t));
}

/** Searchable tokens of a record name: "ESP32-S3-Touch-LCD-4B" → esp32, s3, touch, lcd, 4b, esp32s3touchlcd4b … */
function nameTokens(name: string): string[] {
  const n = norm(name.replace(/[″"]/g, " in ").replace(/(\d)\s*-?\s*inch\b/gi, "$1in "));
  const parts = n.split(/[\s]+/).filter(Boolean);
  const sizes = parts.filter((p) => /^\d+(\.\d+)?in$/.test(p)).map((p) => p.slice(0, -2));
  return [...parts, ...sizes, parts.join("")];
}

export interface HwDoc {
  id: string;
  type: "board" | "display";
  code: string | null;
  name: string;
  tokens: Set<string>; // exact tokens (names, codes, numbers, features)
  names: Set<string>; // tokens of the product name only
  words: string; // free text for soft word matches
  compact: string; // name without separators
}

const FEATURE_WORDS = (x: BoardLite | DisplayLite): string[] => {
  const b = x as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const f: string[] = [];
  if (b.display || b.inch) f.push("display");
  const touch = b.touch ?? (b.display ? b.display.touch : null);
  if (touch && touch !== "none") f.push("touch");
  if (b.encoder) f.push("encoder");
  if (b.ethernet) f.push("ethernet");
  if ((b.ethernet && b.ethernet.poe) || b.poe) f.push("poe", "ethernet");
  if (b.battery) f.push("battery");
  if (b.camera) f.push("camera");
  if (b.audio) f.push("audio");
  if (b.lora) f.push("lora");
  if (b.rs485) f.push("rs485");
  if (b.round) f.push("round");
  if (b.kind === "epaper-panel" || /e-?paper/i.test(String(b.tech ?? b.display?.tech ?? ""))) f.push("epaper");
  return f;
};

function specTokens(inch: number | null | undefined, px: [number, number] | null | undefined, iface?: string | null, tech?: string | null): string[] {
  const t: string[] = [];
  if (inch) t.push(`${inch}in`, String(inch));
  if (px) t.push(`${px[0]}x${px[1]}`, `${px[1]}x${px[0]}`);
  if (iface) t.push(...norm(iface).split(/\s+/));
  if (tech) t.push(norm(tech).replace(/-/g, ""));
  return t;
}

export function boardDoc(b: BoardLite): HwDoc {
  const d = b.display || null;
  const tokens = new Set([
    ...nameTokens(b.name),
    ...(b.code ? [b.code.toLowerCase()] : []),
    b.id,
    ...b.id.split("-").filter((x) => /[a-z]/.test(x)),
    ...(b.vendor ? [norm(b.vendor)] : []),
    b.family.replace(/-/g, ""),
    ...b.family.split("-"),
    ...(b.module ? nameTokens(b.module) : []),
    ...specTokens(d?.inch, d?.px, d?.iface, d?.tech),
    ...FEATURE_WORDS(b),
    ...(b.coprocessor ? nameTokens(b.coprocessor.chip) : []),
  ]);
  return {
    names: new Set(nameTokens(b.name)),
    id: b.id,
    type: "board",
    code: b.code ?? null,
    name: b.name,
    tokens,
    words: norm(`${b.name} ${b.text.summary.en} ${b.text.summary.hu} ${b.note?.en ?? ""} ${b.note?.hu ?? ""}`),
    compact: norm(b.name).replace(/[\s.]/g, ""),
  };
}

export function displayDoc(d: DisplayLite): HwDoc {
  const tokens = new Set([
    ...nameTokens(d.name),
    ...(d.code ? [d.code.toLowerCase()] : []),
    d.id,
    ...d.id.split("-").filter((x) => /[a-z]/.test(x)),
    ...(d.vendor ? [norm(d.vendor)] : []),
    ...(d.family ? [d.family.replace(/-/g, ""), ...d.family.split("-")] : []),
    ...specTokens(d.inch, d.px, d.iface, d.tech),
    ...(d.driverIc ? [norm(d.driverIc)] : []),
    ...(d.touchIc ? [norm(d.touchIc)] : []),
    ...FEATURE_WORDS(d),
    d.kind,
  ]);
  return {
    names: new Set(nameTokens(d.name)),
    id: d.id,
    type: "display",
    code: d.code,
    name: d.name,
    tokens,
    words: norm(`${d.name} ${d.text.summary.en} ${d.text.summary.hu} ${d.note?.en ?? ""} ${d.note?.hu ?? ""}`),
    compact: norm(d.name).replace(/[\s.]/g, ""),
  };
}

const hasDigit = (t: string) => /\d/.test(t);

/**
 * Score of one record for a query. Hard tokens (containing digits: codes, sizes, resolutions, part numbers)
 * must all match exactly; word tokens add score. Returns 0 for no match.
 */
export function hwScore(doc: HwDoc, q: string): number {
  const toks = hwTokens(q);
  if (!toks.length) return 0;
  const joined = toks.join("");
  // exact publication code or exact compact part number
  if (doc.code && toks.length === 1 && toks[0] === doc.code.toLowerCase()) return 1000;
  let score = 0;
  if (joined.length >= 4 && hasDigit(joined) && doc.compact === joined) score += 500;
  let words = 0;
  for (const t of toks) {
    if (hasDigit(t)) {
      // a number that is part of the product name ("LCD-4") beats a number that is only a spec value (4″)
      if (doc.names.has(t)) score += 40;
      else if (doc.tokens.has(t)) score += /^\d+(\.\d+)?$/.test(t) ? 25 : 40;
      else if (t.length >= 4 && /[a-z]/.test(t) && doc.compact.includes(t) && !/[a-z0-9]/.test(doc.compact[doc.compact.indexOf(t) + t.length] ?? "")) score += 30;
      else return 0;
    } else if (doc.tokens.has(t)) {
      score += 12;
      words++;
    } else if (t.length >= 4 && doc.words.includes(t)) {
      score += 4;
      words++;
    }
  }
  const hard = toks.some(hasDigit);
  if (!hard && words === 0) return 0;
  // records of the publication (B/D/X codes) win ties against catalogue-only records
  return score + (doc.code ? 6 : 0);
}

/** Ranked hits; a complete display controller is one hit even though it is both a board and a display. */
export function hwSearch(docs: HwDoc[], q: string, limit = 50): { doc: HwDoc; score: number; both?: boolean }[] {
  const best = new Map<string, { doc: HwDoc; score: number; both?: boolean }>();
  for (const doc of docs) {
    const score = hwScore(doc, q);
    if (score <= 0) continue;
    const prev = best.get(doc.id);
    if (!prev) best.set(doc.id, { doc, score });
    else best.set(doc.id, { doc: prev.doc.type === "display" ? prev.doc : doc, score: Math.max(prev.score, score), both: true });
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || (a.doc.code ?? "~").localeCompare(b.doc.code ?? "~") || a.doc.id.localeCompare(b.doc.id))
    .slice(0, limit);
}

/* ------------------------------------------------------------------ facets */

const sizeBucket = (inch: number | null) =>
  inch == null ? UNKNOWN : inch < 2 ? "lt2" : inch < 3.5 ? "2-3.5" : inch < 5 ? "3.5-5" : inch < 7 ? "5-7" : inch < 10 ? "7-10" : "10+";
const ifaceKey = (s: string | null) => {
  if (!s) return UNKNOWN;
  const u = s.toUpperCase();
  return u.includes("DSI") ? "DSI" : u.includes("QSPI") ? "QSPI" : u.includes("RGB") ? "RGB" : u.includes("I80") || u.includes("8080") ? "I80" : u.includes("UART") ? "UART" : u.includes("SPI") ? "SPI" : u.includes("I2C") || u.includes("I²C") ? "I2C" : "other";
};
const techKey = (s: string | null) => {
  if (!s) return UNKNOWN;
  const u = s.toLowerCase().replace(/[-\s]/g, "");
  return u.includes("amoled") ? "AMOLED" : u.includes("oled") ? "OLED" : u.includes("epaper") || u.includes("eink") ? "e-Paper" : u.includes("ips") ? "IPS" : u.includes("tn") ? "TN" : "LCD";
};
const touchKey = (s: string | null) => (s == null ? UNKNOWN : s === "none" ? "none" : s === "yes" ? "yes" : s.toLowerCase().includes("resist") ? "resistive" : "capacitive");
const bool = (v: boolean | null | undefined) => (v == null ? UNKNOWN : v ? "yes" : "no");

export const BOARD_FACETS = {
  fam: (b: BoardLite) => [b.family],
  vendor: (b: BoardLite) => [b.vendor ?? UNKNOWN],
  form: (b: BoardLite) => [b.form],
  radio: (b: BoardLite) => (b.radios?.length ? b.radios : [UNKNOWN]),
  feat: (b: BoardLite) => {
    const f: string[] = [];
    if (b.display) f.push("display");
    if (b.display && b.display.touch && b.display.touch !== "none") f.push("touch");
    if (b.ethernet) f.push("ethernet");
    if (b.ethernet && b.ethernet.poe) f.push("poe");
    if (b.battery) f.push("battery");
    if (b.camera) f.push("camera");
    if (b.audio) f.push("audio");
    if (b.sd) f.push("sd");
    if (b.lora) f.push("lora");
    if (b.rs485) f.push("rs485");
    if (b.can) f.push("can");
    if (b.psram && b.psram !== "0 MB") f.push("psram");
    if (b.usb?.includes("native")) f.push("usb-native");
    if (b.pinout) f.push("pinout");
    if (b.photo) f.push("photo");
    return f.length ? f : ["none"];
  },
  depth: (b: BoardLite) => [b.depth ?? "full"],
  es: (b: BoardLite) => [b.esphome ? b.esphome.st : "none"],
} satisfies Record<string, (b: BoardLite) => string[]>;
export type BoardFacet = keyof typeof BOARD_FACETS;

export const DISPLAY_FACETS = {
  vendor: (d: DisplayLite) => [d.vendor ?? UNKNOWN],
  kind: (d: DisplayLite) => [d.kind],
  size: (d: DisplayLite) => [sizeBucket(d.inch)],
  res: (d: DisplayLite) => [d.px ? `${d.px[0]}×${d.px[1]}` : UNKNOWN],
  aspect: (d: DisplayLite) => [d.aspect ?? UNKNOWN],
  round: (d: DisplayLite) => [d.round ? "yes" : "no"],
  tech: (d: DisplayLite) => [techKey(d.tech)],
  touch: (d: DisplayLite) => [touchKey(d.touch)],
  buttons: (d: DisplayLite) => [bool(d.buttons)],
  encoder: (d: DisplayLite) => [bool(d.encoder)],
  bus: (d: DisplayLite) => [ifaceKey(d.iface)],
  soc: (d: DisplayLite) => [d.family ?? (d.kind === "complete" ? UNKNOWN : "host")],
  psram: (d: DisplayLite) => [d.psramMB == null ? (d.kind === "complete" ? UNKNOWN : "host") : d.psramMB > 0 ? "yes" : "no"],
  host: (d: DisplayLite) => [d.kind === "complete" ? "no" : "yes"],
  net: (d: DisplayLite) => (d.network.length ? d.network : [d.kind === "complete" ? UNKNOWN : "host"]),
  local: (d: DisplayLite) => [d.kind === "uart-hmi" ? "hmi" : d.kind === "complete" || d.kind === "expansion-display" || d.kind === "bare-display" || d.kind === "epaper-panel" ? "lvgl" : UNKNOWN],
  poe: (d: DisplayLite) => [bool(d.poe)],
  measured: (d: DisplayLite) => [d.mech?.bodyMm || d.mech?.activeMm ? "yes" : d.outlineMm ? "outline" : "no"],
  docs: (d: DisplayLite) => [d.links.docs || d.links.schematic ? "yes" : "no"],
  support: (d: DisplayLite) => [d.displayProfile ? "profile" : d.esphome ? "component" : "none"],
} satisfies Record<string, (d: DisplayLite) => string[]>;
export type DisplayFacet = keyof typeof DISPLAY_FACETS;

export interface HwFilter {
  q: string;
  sel: Record<string, string[]>;
  unknown: boolean; // keep records whose value is unknown for an active facet
}

export function hwFromParams(p: URLSearchParams, keys: string[]): HwFilter {
  const sel: Record<string, string[]> = {};
  for (const k of keys) {
    const v = p.get(k);
    if (v) sel[k] = v.split(",").filter(Boolean);
  }
  return { q: p.get("q") ?? "", sel, unknown: p.get("unk") === "1" };
}

export function hwToParams(f: HwFilter, p: URLSearchParams, keys: string[]): URLSearchParams {
  for (const k of keys) {
    const v = f.sel[k];
    if (v?.length) p.set(k, [...v].sort().join(","));
    else p.delete(k);
  }
  if (f.q) p.set("q", f.q);
  else p.delete("q");
  if (f.unknown) p.set("unk", "1");
  else p.delete("unk");
  return p;
}

export function hwApply<T>(items: T[], facets: Record<string, (x: T) => string[]>, f: HwFilter, skip?: string): T[] {
  return items.filter((it) =>
    Object.entries(f.sel).every(([k, vals]) => {
      if (k === skip || !vals.length || !facets[k]) return true;
      const have = facets[k](it);
      if (f.unknown && have.includes(UNKNOWN)) return true;
      return vals.some((v) => have.includes(v));
    }),
  );
}

export function hwCounts<T>(items: T[], facets: Record<string, (x: T) => string[]>, f: HwFilter): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const k of Object.keys(facets)) {
    const base = hwApply(items, facets, f, k);
    const c: Record<string, number> = {};
    for (const it of base) for (const v of new Set(facets[k](it))) c[v] = (c[v] ?? 0) + 1;
    out[k] = c;
  }
  return out;
}

/* ------------------------------------------------------------------ mounting */

/** Pocket for a test piece: outer size plus a side gap on every side. Never derived from the diagonal. */
export function pocket(outer: [number, number], gapPerSide: number): [number, number] {
  const r = (x: number) => Math.round(x * 100) / 100;
  return [r(outer[0] + 2 * gapPerSide), r(outer[1] + 2 * gapPerSide)];
}
