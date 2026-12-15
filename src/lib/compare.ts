/**
 * Comparison of 2–4 modules. Values are shown in one unit per parameter. A "best" mark is only given
 * among certain values (status ver/pub); unknown, n/a, unsupported and typical-unverified (ds) values never win.
 */
import type { ClientCatalog } from "./client-catalog";
import type { Param, ValueStatus } from "./types";

type Mod = ClientCatalog["modules"][number];
export const RANKABLE: ValueStatus[] = ["ver", "pub"];

export interface CompareCell {
  param?: Param;
  text?: string;
  best?: boolean;
  uncertain?: boolean;
}
export interface CompareRow {
  key: string;
  kind: "param" | "fact";
  cells: CompareCell[];
  differs: boolean;
}

export function parseCompareIds(raw: string | null | undefined, known: (id: string) => boolean): string[] {
  return [...new Set((raw ?? "").split(",").map((s) => s.trim().toUpperCase()).filter((id) => id && known(id)))].slice(0, 4);
}

/** Number used for ranking: for "lower is better" the worst case of a range (upper end), for "higher" the lower end. */
function rankValue(p: Param, better: "lower" | "higher"): number | null {
  if (typeof p.v === "number") return p.v;
  if (Array.isArray(p.v)) return better === "lower" ? p.v[1] : p.v[0];
  return null;
}

export function compareParams(mods: Mod[], keys: ClientCatalog["params"]["keys"]): CompareRow[] {
  const allKeys = [...new Set(mods.flatMap((m) => m.params.map((p) => p.k)))].sort((a, b) => Object.keys(keys).indexOf(a) - Object.keys(keys).indexOf(b));
  return allKeys.map((k) => {
    const def = keys[k];
    const params = mods.map((m) => m.params.find((p) => p.k === k));
    const cells: CompareCell[] = params.map((p) => ({ param: p, uncertain: !p || !RANKABLE.includes(p.st) }));
    if (def?.better) {
      const ranked = params.map((p) => (p && RANKABLE.includes(p.st) ? rankValue(p, def.better!) : null));
      const vals = ranked.filter((v): v is number => v !== null);
      // a winner needs at least two certain values to compare
      if (vals.length >= 2) {
        const best = def.better === "lower" ? Math.min(...vals) : Math.max(...vals);
        const ties = vals.filter((v) => v === best).length;
        if (ties < vals.length) ranked.forEach((v, i) => v === best && (cells[i].best = true));
      }
    }
    const sig = params.map((p) => (p ? `${JSON.stringify(p.v)}|${p.st}` : "-"));
    return { key: k, kind: "param" as const, cells, differs: new Set(sig).size > 1 };
  });
}

export function factRow(key: string, values: string[]): CompareRow {
  return { key, kind: "fact", cells: values.map((text) => ({ text })), differs: new Set(values).size > 1 };
}
