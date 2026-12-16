"use client";
/**
 * Boards and displays explorer: search, facets with counts, "keep unknown" toggle and (displays) compare 2–4.
 * Every choice lives in the URL, so a filtered view can be shared and survives language switch and back navigation.
 */
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { BoardLite, DisplayLite, Lang } from "@/lib/types";
import { l, t, fmtNum } from "@/lib/i18n";
import {
  BOARD_FACETS, DISPLAY_FACETS, UNKNOWN, boardDoc, displayDoc, hwApply, hwCounts, hwFromParams, hwSearch, hwToParams, type HwFilter,
} from "@/lib/hw";
import { hwTitle, hwValue } from "@/lib/hw-labels";
import { useCatalog } from "./useCatalog";

type Mode = "boards" | "displays";
const OPEN: Record<Mode, string[]> = { boards: ["fam", "feat"], displays: ["kind", "size", "touch", "bus"] };
const ORDER: Record<Mode, string[]> = {
  boards: ["fam", "feat", "radio", "vendor", "form", "es", "depth"],
  displays: ["kind", "size", "touch", "bus", "tech", "res", "aspect", "round", "buttons", "encoder", "soc", "psram", "host", "net", "local", "poe", "measured", "docs", "support", "vendor"],
};
const TXT = {
  search: { en: "Search by name, code, size or feature", hu: "Keresés név, kód, méret vagy funkció szerint" },
  results: { en: "{n} results", hu: "{n} találat" },
  unknown: { en: "Also show records where the value is unknown", hu: "Az ismeretlen értékű rekordok is látszanak" },
  compare: { en: "Compare", hu: "Összehasonlítás" },
  onlyDiff: { en: "Only differences", hu: "Csak a különbségek" },
  pick: { en: "Pick 2–4 displays to compare", hu: "Válassz 2–4 kijelzőt az összehasonlításhoz" },
  clear: { en: "Clear", hu: "Törlés" },
  sheet: { en: "publication sheet", hu: "kiadványlap" },
  host: { en: "needs a host", hu: "gazdát igényel" },
  untested: { en: "touch not tested", hu: "érintés nem tesztelt" },
} as const;
const tx = (lang: Lang, k: keyof typeof TXT, n?: number) => TXT[k][lang].replace("{n}", String(n ?? ""));

export function HwExplorer({ lang, mode }: { lang: Lang; mode: Mode }) {
  const { cat, error } = useCatalog();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [showFilters, setShowFilters] = useState(false);
  const [onlyDiff, setOnlyDiff] = useState(true);
  const keys = ORDER[mode];
  const filter: HwFilter = useMemo(() => hwFromParams(new URLSearchParams(params?.toString()), keys), [params, keys]);
  const cmp = useMemo(() => (params?.get("cmp") ?? "").split(",").filter(Boolean).slice(0, 4), [params]);

  const setParams = useCallback(
    (mut: (p: URLSearchParams) => void) => {
      const p = new URLSearchParams(params?.toString());
      mut(p);
      const s = p.toString();
      router.replace(`${pathname}${s ? `?${s}` : ""}`, { scroll: false });
      setTimeout(() => window.dispatchEvent(new Event("atlas:urlchange")), 0);
    },
    [params, pathname, router],
  );
  const setFilter = (f: HwFilter) => setParams((p) => hwToParams(f, p, keys));

  const items = useMemo<(BoardLite | DisplayLite)[]>(() => (cat ? (mode === "boards" ? cat.boards : cat.displays) : []), [cat, mode]);
  const facets = (mode === "boards" ? BOARD_FACETS : DISPLAY_FACETS) as unknown as Record<string, (x: BoardLite | DisplayLite) => string[]>;
  const docs = useMemo(() => items.map((x) => (mode === "boards" ? boardDoc(x as BoardLite) : displayDoc(x as DisplayLite))), [items, mode]);
  const base = useMemo(() => {
    if (!filter.q.trim()) return [...items].sort((a, b) => Number(!!(b as BoardLite).reference) - Number(!!(a as BoardLite).reference) || ((a as BoardLite).code ?? "~").localeCompare((b as BoardLite).code ?? "~") || a.name.localeCompare(b.name));
    const byId = new Map(items.map((x) => [x.id, x]));
    return hwSearch(docs, filter.q, 500).map((h) => byId.get(h.doc.id)!).filter(Boolean);
  }, [items, docs, filter.q]);
  const list = useMemo(() => hwApply(base, facets, filter), [base, facets, filter]);
  const counts = useMemo(() => hwCounts(base, facets, filter), [base, facets, filter]);

  if (error) return <p className="text-err-700">{t(lang, "offline.text")}</p>;
  if (!cat) return <p aria-busy="true">{t(lang, "search.loading")}</p>;

  const famName = (id: string) => cat.families.find((f) => f.id === id)?.name ?? id;
  const extra = (f: string): Record<string, string> | undefined =>
    f === "fam" || f === "soc" ? Object.fromEntries(cat.families.map((x) => [x.id, x.name])) : f === "radio" ? Object.fromEntries(Object.entries(cat.radios).map(([k, v]) => [k, v[lang]])) : undefined;
  const nActive = Object.values(filter.sel).reduce((a, v) => a + v.length, 0);
  const toggle = (f: string, v: string) => {
    const cur = filter.sel[f] ?? [];
    setFilter({ ...filter, sel: { ...filter.sel, [f]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } });
  };
  const toggleCmp = (id: string) =>
    setParams((p) => {
      const next = cmp.includes(id) ? cmp.filter((x) => x !== id) : [...cmp, id].slice(-4);
      if (next.length) p.set("cmp", next.join(","));
      else p.delete("cmp");
    });

  const panel = (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-navy-900">{t(lang, "filters.title")}</h2>
        {nActive > 0 && (
          <button type="button" className="text-sm text-teal-600 underline" onClick={() => setFilter({ q: filter.q, sel: {}, unknown: filter.unknown })}>
            {t(lang, "filters.reset")}
          </button>
        )}
      </div>
      <label className="card flex items-start gap-2 p-3 text-sm">
        <input type="checkbox" checked={filter.unknown} onChange={(e) => setFilter({ ...filter, unknown: e.target.checked })} data-testid="hw-unknown" />
        <span>{tx(lang, "unknown")}</span>
      </label>
      {keys.map((f) => {
        const c = counts[f] ?? {};
        const vals = [...new Set([...Object.keys(c), ...(filter.sel[f] ?? [])])].sort((a, b) => (a === UNKNOWN ? 1 : b === UNKNOWN ? -1 : (c[b] ?? 0) - (c[a] ?? 0) || a.localeCompare(b)));
        if (vals.length < 2 && !(filter.sel[f]?.length)) return null;
        const selN = filter.sel[f]?.length ?? 0;
        return (
          <details key={f} className="card group p-0" open={OPEN[mode].includes(f) || selN > 0}>
            <summary className="flex cursor-pointer items-center justify-between px-3 py-2 font-semibold">
              <span>
                {hwTitle(lang, f)}
                {selN > 0 && <span className="badge badge-info ml-2">{selN}</span>}
              </span>
              <span aria-hidden className="text-slate-500 group-open:rotate-180">
                ▾
              </span>
            </summary>
            <ul className="max-h-72 space-y-0.5 overflow-y-auto px-3 pb-3">
              {vals.map((v) => (
                <li key={v}>
                  <label className={`flex min-h-8 cursor-pointer items-center gap-2 text-sm ${v === UNKNOWN ? "text-slate-500 italic" : ""}`}>
                    <input type="checkbox" checked={filter.sel[f]?.includes(v) ?? false} onChange={() => toggle(f, v)} data-testid={`hw-f-${f}-${v}`} />
                    <span className="flex-1">{hwValue(lang, f, v, extra(f))}</span>
                    <span className="text-xs text-slate-500 tabular-nums">{c[v] ?? 0}</span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );

  const cmpItems = cmp.map((id) => cat.displays.find((d) => d.id === id)).filter((d): d is DisplayLite => !!d);

  return (
    <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:gap-6">
      <aside className="mb-4 lg:mb-0" aria-label={t(lang, "filters.title")}>
        <button type="button" className="btn mb-3 w-full lg:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
          ⚙ {showFilters ? t(lang, "filters.hide") : t(lang, "filters.show")}
          {nActive > 0 && <span className="badge badge-info">{nActive}</span>}
        </button>
        <div className={`${showFilters ? "block" : "hidden"} lg:block`}>{panel}</div>
      </aside>
      <div className="min-w-0">
        <form
          role="search"
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = new FormData(e.currentTarget).get("q");
            setFilter({ ...filter, q: String(v ?? "") });
          }}
        >
          <input
            name="q"
            type="search"
            defaultValue={filter.q}
            key={filter.q}
            placeholder={tx(lang, "search")}
            aria-label={tx(lang, "search")}
            className="input flex-1"
            data-testid="hw-q"
            onChange={(e) => {
              if (!e.target.value) setFilter({ ...filter, q: "" });
            }}
          />
          <button className="btn btn-primary" type="submit">
            🔍
          </button>
        </form>
        <p className="mb-3 text-sm text-slate-600" aria-live="polite" data-testid="hw-count">
          {tx(lang, "results", list.length)}
        </p>

        {mode === "displays" && (
          <div className="card mb-4 p-3" data-testid="hw-compare">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-navy-900">
                ⚖ {tx(lang, "compare")} {cmpItems.length > 0 && `(${cmpItems.length}/4)`}
              </h2>
              {cmpItems.length > 0 && (
                <div className="flex items-center gap-3 text-sm">
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} /> {tx(lang, "onlyDiff")}
                  </label>
                  <button type="button" className="text-teal-600 underline" onClick={() => setParams((p) => p.delete("cmp"))}>
                    {tx(lang, "clear")}
                  </button>
                </div>
              )}
            </div>
            {cmpItems.length < 2 ? <p className="mt-1 text-sm text-slate-600">{tx(lang, "pick")}</p> : <CompareTable lang={lang} items={cmpItems} onlyDiff={onlyDiff} famName={famName} />}
          </div>
        )}

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="hw-list">
          {list.slice(0, 300).map((x) =>
            mode === "boards" ? (
              <BoardCard key={x.id} lang={lang} b={x as BoardLite} famName={famName} />
            ) : (
              <DisplayCard key={x.id} lang={lang} d={x as DisplayLite} famName={famName} picked={cmp.includes(x.id)} onPick={() => toggleCmp(x.id)} />
            ),
          )}
        </ul>
      </div>
    </div>
  );
}

function BoardCard({ lang, b, famName }: { lang: Lang; b: BoardLite; famName: (id: string) => string }) {
  const feats = BOARD_FACETS.feat(b).filter((f) => f !== "none" && f !== "pinout" && f !== "photo");
  return (
    <li className="card flex flex-col p-4" data-testid="hw-item" data-id={b.id}>
      {b.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.photo.url} alt={`${b.name}`} loading="lazy" className="figure-img mb-2 h-28 w-full rounded object-contain" />
      )}
      <div className="flex items-start justify-between gap-2">
        <Link href={`/${lang}/boards/${b.id}`} className="font-semibold text-navy-900">
          {b.name}
        </Link>
        {b.code && <span className="badge badge-info font-mono">{b.code}</span>}
      </div>
      <p className="mt-1 line-clamp-3 text-sm text-slate-700">{l(lang, b.text.summary)}</p>
      <p className="mt-auto flex flex-wrap gap-1 pt-2 text-xs">
        <span className="badge badge-muted">{famName(b.family)}</span>
        {b.vendor && <span className="badge badge-muted">{b.vendor}</span>}
        {b.reference && <span className="badge badge-ok">★ {t(lang, "boards.reference")}</span>}
        {b.depth === "sheet" && <span className="badge badge-warn">📘 {tx(lang, "sheet")}</span>}
        {feats.slice(0, 5).map((f) => (
          <span key={f} className="badge badge-muted">
            {hwValue(lang, "feat", f)}
          </span>
        ))}
      </p>
    </li>
  );
}

function DisplayCard({ lang, d, famName, picked, onPick }: { lang: Lang; d: DisplayLite; famName: (id: string) => string; picked: boolean; onPick: () => void }) {
  return (
    <li className="card flex flex-col p-4" data-testid="hw-item" data-id={d.id}>
      <div className="flex items-start justify-between gap-2">
        <Link href={`/${lang}/displays/${d.id}`} className="font-semibold text-navy-900">
          {d.name}
        </Link>
        {d.code && <span className="badge badge-info font-mono">{d.code}</span>}
      </div>
      <p className="mt-1 text-sm font-medium tabular-nums">
        {d.inch != null ? `${fmtNum(lang, d.inch)}″` : "?″"} · {d.px ? `${d.px[0]}×${d.px[1]}` : "?"} · {d.iface ?? "?"}
        {d.tech ? ` · ${d.tech}` : ""}
      </p>
      <p className="mt-1 line-clamp-2 text-sm text-slate-700">{l(lang, d.text.summary)}</p>
      <p className="mt-auto flex flex-wrap gap-1 pt-2 text-xs">
        <span className="badge badge-muted">{hwValue(lang, "kind", d.kind)}</span>
        {d.family && <span className="badge badge-muted">{famName(d.family)}</span>}
        {d.hostRequired && <span className="badge badge-warn">{tx(lang, "host")}</span>}
        {d.touch && d.touch !== "none" && <span className="badge badge-muted">{tx(lang, "untested")}</span>}
        {d.displayProfile && <span className="badge badge-info">{hwValue(lang, "support", "profile")}</span>}
      </p>
      <label className="mt-2 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={picked} onChange={onPick} data-testid="hw-cmp" /> {tx(lang, "compare")}
      </label>
    </li>
  );
}

function CompareTable({ lang, items, onlyDiff, famName }: { lang: Lang; items: DisplayLite[]; onlyDiff: boolean; famName: (id: string) => string }) {
  const rows: [string, (d: DisplayLite) => string][] = [
    [hwTitle(lang, "kind"), (d) => hwValue(lang, "kind", d.kind)],
    [lang === "hu" ? "Átló" : "Diagonal", (d) => (d.inch != null ? `${fmtNum(lang, d.inch)}″` : "?")],
    [hwTitle(lang, "res"), (d) => (d.px ? `${d.px[0]}×${d.px[1]}` : "?")],
    [hwTitle(lang, "aspect"), (d) => d.aspect ?? "?"],
    [hwTitle(lang, "tech"), (d) => d.tech ?? "?"],
    [hwTitle(lang, "bus"), (d) => d.iface ?? "?"],
    [hwTitle(lang, "touch"), (d) => (d.touch ? `${hwValue(lang, "touch", d.touch)}${d.touchIc ? ` (${d.touchIc})` : ""}` : "?")],
    [hwTitle(lang, "soc"), (d) => (d.family ? famName(d.family) : d.hostRequired ? l(lang, d.hostRequired) : "?")],
    [hwTitle(lang, "psram"), (d) => (d.psramMB != null ? `${d.psramMB} MB` : "?")],
    [hwTitle(lang, "net"), (d) => (d.network.length ? d.network.map((n) => hwValue(lang, "net", n)).join(", ") : "?")],
    [hwTitle(lang, "poe"), (d) => hwValue(lang, "poe", d.poe == null ? UNKNOWN : d.poe ? "yes" : "no")],
    [lang === "hu" ? "Körvonal (mm)" : "Outline (mm)", (d) => (d.outlineMm ? d.outlineMm.map((v) => (v == null ? "?" : fmtNum(lang, v))).join(" × ") : "?")],
    [lang === "hu" ? "Kijelzőprofil" : "Display profile", (d) => d.displayProfile ?? (lang === "hu" ? "nincs azonosítva" : "not identified")],
    [lang === "hu" ? "Érintés tesztelve" : "Touch tested", () => (lang === "hu" ? "nem" : "no")],
  ];
  const shown = rows.filter(([, f]) => !onlyDiff || new Set(items.map(f)).size > 1);
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="tbl text-sm">
        <thead>
          <tr>
            <th scope="col"></th>
            {items.map((d) => (
              <th key={d.id} scope="col">
                {d.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map(([label, f]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {items.map((d) => (
                <td key={d.id}>{f(d)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
