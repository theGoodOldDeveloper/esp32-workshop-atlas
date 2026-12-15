/**
 * Facet filters: OR inside a group, AND between groups; optional "has all of" for quantities;
 * exclusions; numeric ranges on typed parameters (unknown values never pass and are counted).
 * The whole state round-trips through the URL query.
 */
import type { ClientCatalog } from "./client-catalog";

type Mod = ClientCatalog["modules"][number];

export const FACETS = ["cat", "bus", "q", "task", "room", "role", "tech", "kind", "es", "origin", "cert", "logic", "diff"] as const;
export type Facet = (typeof FACETS)[number];
/** Facets that describe an electrical requirement: never relaxed automatically, never suggested for relaxing. */
export const ELECTRICAL: Facet[] = ["logic"];

export interface NumFilter {
  k: string; // param key or "supply"
  op: "lte" | "gte" | "has"; // has: value range contains v (supply works at v)
  v: number;
}
export interface FilterState {
  sel: Partial<Record<Facet, string[]>>;
  not: Partial<Record<Facet, string[]>>;
  qAll: boolean;
  num: NumFilter[];
}
export const emptyFilters = (): FilterState => ({ sel: {}, not: {}, qAll: false, num: [] });

export function facetValues(m: Mod, f: Facet): string[] {
  switch (f) {
    case "cat": return [m.category];
    case "bus": return m.bus;
    case "q": return m.q;
    case "task": return m.tasks;
    case "room": return m.rooms;
    case "role": return m.roles;
    case "tech": return m.tech;
    case "kind": return [m.kind];
    case "es": return [m.esphome.support];
    case "origin": return [m.origin];
    case "cert": return [m.certainty];
    case "logic": return [m.logic];
    case "diff": return [String(m.difficulty)];
  }
}

/** Numeric value of a parameter for range filtering; null when unknown / not applicable. */
export function numericOf(m: Mod, k: string): { lo: number; hi: number } | null {
  if (k === "supply") return m.supply ? { lo: m.supply.min, hi: m.supply.max } : null;
  const p = m.params.find((x) => x.k === k);
  if (!p || p.st === "unknown" || p.st === "na" || p.st === "unsupported") return null;
  if (typeof p.v === "number") return { lo: p.v, hi: p.v };
  if (Array.isArray(p.v)) return { lo: p.v[0], hi: p.v[1] };
  return null;
}

function passNum(m: Mod, n: NumFilter): boolean | null {
  const v = numericOf(m, n.k);
  if (!v) return null;
  if (n.op === "has") return v.lo <= n.v + 1e-9 && v.hi >= n.v - 1e-9;
  if (n.op === "lte") return v.hi <= n.v + 1e-9;
  return v.lo >= n.v - 1e-9;
}

export function matches(m: Mod, s: FilterState, skip?: Facet): { ok: boolean; unknown: boolean } {
  for (const f of FACETS) {
    const vals = facetValues(m, f);
    const no = s.not[f];
    if (no?.length && vals.some((v) => no.includes(v))) return { ok: false, unknown: false };
    if (f === skip) continue;
    const sel = s.sel[f];
    if (!sel?.length) continue;
    const ok = f === "q" && s.qAll ? sel.every((v) => vals.includes(v)) : sel.some((v) => vals.includes(v));
    if (!ok) return { ok: false, unknown: false };
  }
  for (const n of s.num) {
    const r = passNum(m, n);
    if (r === null) return { ok: false, unknown: true };
    if (!r) return { ok: false, unknown: false };
  }
  return { ok: true, unknown: false };
}

export function applyFilters(mods: Mod[], s: FilterState) {
  let unknown = 0;
  const out = mods.filter((m) => {
    const r = matches(m, s);
    if (r.unknown) unknown++;
    return r.ok;
  });
  return { list: out, unknownExcluded: unknown };
}

/** Counts per facet value, computed with every other active filter applied. */
export function facetCounts(mods: Mod[], s: FilterState): Record<Facet, Record<string, number>> {
  const out = {} as Record<Facet, Record<string, number>>;
  for (const f of FACETS) {
    const c: Record<string, number> = {};
    for (const m of mods) {
      if (!matches(m, s, f).ok) continue;
      for (const v of facetValues(m, f)) c[v] = (c[v] ?? 0) + 1;
    }
    out[f] = c;
  }
  return out;
}

export interface Relaxation {
  facet: Facet | "num";
  value: string;
  count: number;
}
/** When nothing matches: which single filter, if removed, would give results. Electrical filters are kept. */
export function relaxations(mods: Mod[], s: FilterState): Relaxation[] {
  const out: Relaxation[] = [];
  for (const f of FACETS) {
    if (ELECTRICAL.includes(f)) continue;
    for (const v of s.sel[f] ?? []) {
      const next: FilterState = { ...s, sel: { ...s.sel, [f]: (s.sel[f] ?? []).filter((x) => x !== v) } };
      const n = applyFilters(mods, next).list.length;
      if (n) out.push({ facet: f, value: v, count: n });
    }
  }
  s.num.forEach((n, i) => {
    if (n.k === "supply") return; // electrical
    const next: FilterState = { ...s, num: s.num.filter((_, j) => j !== i) };
    const c = applyFilters(mods, next).list.length;
    if (c) out.push({ facet: "num", value: `${n.k}:${n.op}:${n.v}`, count: c });
  });
  return out.sort((a, b) => b.count - a.count);
}

// ---- URL state ---------------------------------------------------------------------------------
/** URL key per facet; the quantity facet must not collide with the search query "q". */
export const urlKey = (f: Facet) => (f === "q" ? "meas" : f);

export function filtersToParams(s: FilterState, p = new URLSearchParams()): URLSearchParams {
  for (const f of FACETS) {
    const k = urlKey(f);
    p.delete(k);
    p.delete(`x${k}`);
    if (s.sel[f]?.length) p.set(k, s.sel[f]!.join(","));
    if (s.not[f]?.length) p.set(`x${k}`, s.not[f]!.join(","));
  }
  p.delete("qall");
  if (s.qAll) p.set("qall", "1");
  p.delete("num");
  if (s.num.length) p.set("num", s.num.map((n) => `${n.k}:${n.op}:${n.v}`).join(","));
  return p;
}

export function filtersFromParams(p: URLSearchParams | Record<string, string | string[] | undefined>): FilterState {
  const get = (k: string): string | undefined => {
    if (p instanceof URLSearchParams) return p.get(k) ?? undefined;
    const v = p[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const s = emptyFilters();
  for (const f of FACETS) {
    const a = get(urlKey(f));
    const x = get(`x${urlKey(f)}`);
    if (a) s.sel[f] = a.split(",").filter(Boolean);
    if (x) s.not[f] = x.split(",").filter(Boolean);
  }
  s.qAll = get("qall") === "1";
  const num = get("num");
  if (num)
    s.num = num.split(",").map((t) => {
      const [k, op, v] = t.split(":");
      return { k, op: (op === "lte" || op === "gte" || op === "has" ? op : "has") as NumFilter["op"], v: Number(v) };
    }).filter((n) => n.k && Number.isFinite(n.v));
  return s;
}

export const activeCount = (s: FilterState) =>
  Object.values(s.sel).reduce((a, v) => a + (v?.length ?? 0), 0) + Object.values(s.not).reduce((a, v) => a + (v?.length ?? 0), 0) + s.num.length;
