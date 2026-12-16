"use client";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { Lang } from "@/lib/types";
import { t, l, fmtNum } from "@/lib/i18n";
import type { ClientCatalog } from "@/lib/client-catalog";
import { FACETS, applyFilters, facetCounts, filtersFromParams, filtersToParams, relaxations, activeCount, emptyFilters, type Facet, type FilterState } from "@/lib/filters";
import type { Chip, Hit, Why } from "@/lib/search";
import { facetLabel, groupLabel } from "@/lib/labels";
import { useCatalog, useDocs } from "./useCatalog";
import { boardDoc, displayDoc, hwSearch } from "@/lib/hw";
import { matchAnswers } from "@/lib/answers";
import { useCompareList, useFavorites } from "./storage";

type Mod = ClientCatalog["modules"][number];
const FACET_ORDER: Facet[] = ["cat", "q", "bus", "task", "room", "tech", "role", "kind", "es", "logic", "origin", "cert", "diff"];
const OPEN_BY_DEFAULT: Facet[] = ["cat", "q", "bus"];
const SUPPLY_OPTIONS = [3.3, 5, 12];

function chipText(cat: ClientCatalog, lang: Lang, c: Chip): string {
  const g = c.group;
  if (g === "q" || g === "bus" || g === "tech" || g === "role" || g === "task") return groupLabel(cat.taxonomy, g, c.key, lang);
  if (g === "supply" || g === "logic") return `${fmtNum(lang, Number(c.key))} V`;
  return c.key;
}

function whyText(cat: ClientCatalog, lang: Lang, w: Why): string {
  switch (w.k) {
    case "exact":
      return t(lang, "why.exact");
    case "field":
      return t(lang, `why.field.${w.v}` as "why.field.text");
    case "q":
    case "bus":
    case "tech":
      return `${t(lang, `why.${w.k}`)}: ${groupLabel(cat.taxonomy, w.k, w.v, lang)}`;
    case "task":
      return t(lang, "why.task");
    case "supply":
    case "logic":
      return `${t(lang, `why.${w.k}`)} ${fmtNum(lang, Number(w.v))} V`;
    default:
      return `${t(lang, `why.${w.k}` as "why.addr")}: ${w.v}`;
  }
}

export function ModuleExplorer({ lang }: { lang: Lang }) {
  const { cat, engine, error } = useCatalog();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = params?.get("q") ?? "";
  const ignore = useMemo(() => (params?.get("ign") ?? "").split(",").filter(Boolean), [params]);
  const view = params?.get("view") === "table" ? "table" : "cards";
  const sort = params?.get("sort") ?? "relevance";
  const filters = useMemo(() => (params ? filtersFromParams(params) : emptyFilters()), [params]);
  const [showFilters, setShowFilters] = useState(false);
  const fav = useFavorites();
  const cmp = useCompareList();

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
  const setFilters = (next: FilterState) => setParams((p) => filtersToParams(next, p));

  const result = useMemo(() => (engine && q ? engine.search(q, { ignore, lang }) : null), [engine, q, ignore, lang]);
  const base: Mod[] = useMemo(() => {
    if (!cat) return [];
    if (!result) return cat.modules;
    const byId = new Map(cat.modules.map((m) => [m.id, m]));
    return result.hits.map((h) => byId.get(h.id)!).filter(Boolean);
  }, [cat, result]);
  const hitById = useMemo(() => new Map<string, Hit>((result?.hits ?? []).map((h) => [h.id, h])), [result]);
  const filtered = useMemo(() => applyFilters(base, filters), [base, filters]);
  const counts = useMemo(() => facetCounts(base, filters), [base, filters]);
  const list = useMemo(() => {
    const arr = [...filtered.list];
    if (sort === "id" || (!q && sort === "relevance")) arr.sort((a, b) => a.id.localeCompare(b.id));
    else if (sort === "name") arr.sort((a, b) => a.names[lang].localeCompare(b.names[lang], lang));
    else if (sort === "difficulty") arr.sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id));
    return arr;
  }, [filtered.list, sort, q, lang]);
  const relax = useMemo(() => (list.length === 0 && activeCount(filters) ? relaxations(base, filters) : []), [list.length, filters, base]);
  const hwDocs = useMemo(() => (cat ? [...cat.boards.map(boardDoc), ...cat.displays.map(displayDoc)] : []), [cat]);
  const answerHit = useMemo(() => (cat && q.trim() ? matchAnswers(cat.answers, q)[0] : undefined), [cat, q]);
  const hwHits = useMemo(() => (q.trim() ? hwSearch(hwDocs, q, 8) : []), [hwDocs, q]);
  const docs = useDocs(!!q);
  const docHits = useMemo(() => (docs && q ? docs.search(q).slice(0, 8).map((h) => docs.docs.find((d) => d.id === h.id)!).filter(Boolean) : []), [docs, q]);

  if (error) return <p className="text-err-700">{t(lang, "offline.text")}</p>;
  if (!cat) return <p aria-busy="true">{t(lang, "search.loading")}</p>;
  const tax = cat.taxonomy;
  const supplyNum = filters.num.find((n) => n.k === "supply" && n.op === "has");
  const nActive = activeCount(filters);

  const toggle = (f: Facet, v: string) => {
    const cur = filters.sel[f] ?? [];
    setFilters({ ...filters, sel: { ...filters.sel, [f]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } });
  };
  const toggleNot = (f: Facet, v: string) => {
    const cur = filters.not[f] ?? [];
    setFilters({ ...filters, not: { ...filters.not, [f]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } });
  };
  const removeRelax = (facet: string, value: string) => {
    if (facet === "num") setFilters({ ...filters, num: filters.num.filter((n) => `${n.k}:${n.op}:${n.v}` !== value) });
    else toggle(facet as Facet, value);
  };

  const filterPanel = (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-navy-900">{t(lang, "filters.title")}</h2>
        {nActive > 0 && (
          <button type="button" className="text-sm text-teal-600 underline" onClick={() => setFilters(emptyFilters())}>
            {t(lang, "filters.reset")}
          </button>
        )}
      </div>
      <fieldset className="card p-3">
        <legend className="px-1 text-sm font-semibold">{t(lang, "filters.supplyAt")}</legend>
        <div className="flex flex-wrap gap-2">
          {SUPPLY_OPTIONS.map((v) => {
            const on = supplyNum?.v === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                className={`btn !min-h-8 !py-1 ${on ? "btn-primary" : ""}`}
                onClick={() => setFilters({ ...filters, num: [...filters.num.filter((n) => n.k !== "supply"), ...(on ? [] : [{ k: "supply", op: "has" as const, v }])] })}
              >
                {on ? "✓ " : ""}
                {fmtNum(lang, v)} V
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-slate-600">{t(lang, "filters.numUnknown")}</p>
      </fieldset>
      {FACET_ORDER.map((f) => {
        const values = Object.keys(tax[{ cat: "categories", bus: "buses", q: "quantities", task: "tasks", room: "rooms", role: "roles", tech: "technologies", kind: "kinds", es: "esphomeSupport", origin: "origin", cert: "certainty", diff: "difficulty", logic: "" }[f] as keyof typeof tax] ?? (f === "logic" ? { "3.3": 0, "5": 0, unknown: 0 } : {}));
        const all = [...new Set([...values, ...Object.keys(counts[f]), ...(filters.sel[f] ?? []), ...(filters.not[f] ?? [])])].filter((v) => counts[f][v] || filters.sel[f]?.includes(v) || filters.not[f]?.includes(v));
        if (!all.length) return null;
        all.sort((a, b) => (counts[f][b] ?? 0) - (counts[f][a] ?? 0));
        const selCount = (filters.sel[f]?.length ?? 0) + (filters.not[f]?.length ?? 0);
        return (
          <details key={f} className="card group p-0" open={OPEN_BY_DEFAULT.includes(f) || selCount > 0}>
            <summary className="flex cursor-pointer items-center justify-between px-3 py-2 font-semibold">
              <span>
                {t(lang, `facet.${f}`)}
                {selCount > 0 && <span className="badge badge-info ml-2">{selCount}</span>}
              </span>
              <span aria-hidden className="text-slate-500 group-open:rotate-180">
                ▾
              </span>
            </summary>
            <div className="max-h-72 overflow-y-auto px-3 pb-3">
              {f === "q" && (
                <label className="mb-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={filters.qAll} onChange={(e) => setFilters({ ...filters, qAll: e.target.checked })} />
                  {t(lang, "filters.all")}
                </label>
              )}
              <ul className="space-y-0.5">
                {all.map((v) => {
                  const on = filters.sel[f]?.includes(v) ?? false;
                  const off = filters.not[f]?.includes(v) ?? false;
                  const label = facetLabel(tax, f, v, lang);
                  return (
                    <li key={v} className="flex items-center gap-1">
                      <label className={`flex min-h-8 flex-1 cursor-pointer items-center gap-2 text-sm ${off ? "text-slate-400 line-through" : ""}`}>
                        <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(f, v)} />
                        <span className="flex-1">{label}</span>
                        <span className="text-xs text-slate-500 tabular-nums">{counts[f][v] ?? 0}</span>
                      </label>
                      {f !== "logic" && (
                        <button
                          type="button"
                          className={`rounded px-1.5 text-xs ${off ? "bg-err-50 text-err-700" : "text-slate-400 hover:text-err-700"}`}
                          aria-pressed={off}
                          aria-label={`${t(lang, "filters.exclude")}: ${label}`}
                          title={t(lang, "filters.exclude")}
                          onClick={() => toggleNot(f, v)}
                        >
                          ⊘
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </details>
        );
      })}
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:gap-6">
      <aside className="mb-4 lg:mb-0" aria-label={t(lang, "filters.title")}>
        <button type="button" className="btn mb-3 w-full lg:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
          ⚙ {showFilters ? t(lang, "filters.hide") : t(lang, "filters.show")}
          {nActive > 0 && <span className="badge badge-info">{nActive}</span>}
        </button>
        <div className={`${showFilters ? "block" : "hidden"} lg:block`}>{filterPanel}</div>
      </aside>

      <div className="min-w-0">
        {result && (result.chips.length > 0 || ignore.length > 0) && (
          <div className="mb-3 flex flex-wrap items-center gap-2" data-testid="chips">
            <span className="text-sm text-slate-600">{t(lang, "search.chipsTitle")}:</span>
            {result.chips.map((c) => (
              <span key={`${c.group}:${c.key}`} className="chip">
                <span className="text-xs text-slate-500">{t(lang, `chip.${c.group}`)}:</span> {chipText(cat, lang, c)}
                <button
                  type="button"
                  className="ml-1 rounded-full px-1 text-slate-500 hover:bg-surface hover:text-err-700"
                  aria-label={t(lang, "search.removeChip", { x: chipText(cat, lang, c) })}
                  onClick={() => setParams((p) => p.set("ign", [...ignore, `${c.group}:${c.key}`].join(",")))}
                >
                  ✕
                </button>
              </span>
            ))}
            {ignore.length > 0 && (
              <button type="button" className="text-sm text-teal-600 underline" onClick={() => setParams((p) => p.delete("ign"))}>
                ↺
              </button>
            )}
          </div>
        )}
        {result?.task && (
          <div className="card mb-3 border-teal-500/40 bg-teal-50 p-3" data-testid="task-banner">
            <span className="text-sm text-slate-600">{t(lang, "search.task")}: </span>
            <Link href={`/${lang}/tasks/${result.task.id}`} className="font-semibold">
              {l(lang, result.task.title)}
            </Link>
            <p className="mt-1 text-sm text-slate-700">{l(lang, result.task.why)}</p>
          </div>
        )}
        {result?.notes.map((n, i) => (
          <p key={i} className="mb-3 rounded-lg border-l-4 border-gold-500 bg-gold-100/50 p-2 text-sm" data-testid="search-note">
            ℹ {l(lang, n)}
          </p>
        ))}
        {answerHit && (
          <p className="card mb-3 border-teal-500/40 bg-teal-50 p-3 text-sm" data-testid="answer-banner">
            💡 {lang === "hu" ? "Kidolgozott válasz: " : "Worked answer: "}
            <Link href={`/${lang}/choose?q=${encodeURIComponent(q)}`} className="font-semibold">
              {answerHit.answer.q[lang]}
            </Link>
          </p>
        )}
        {hwHits.length > 0 && (
          <div className="card mb-3 p-3" data-testid="hw-hits">
            <h2 className="text-sm font-semibold text-slate-600">{lang === "hu" ? "Panelek és kijelzők" : "Boards and displays"}</h2>
            <ul className="mt-1 flex flex-wrap gap-2">
              {hwHits.map((h) => (
                <li key={h.doc.id}>
                  <Link href={`/${lang}/${h.doc.type === "display" ? "displays" : "boards"}/${h.doc.id}`} className="chip no-underline">
                    {h.doc.code && <span className="font-mono text-xs">{h.doc.code}</span>} {h.doc.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {result?.loose && list.length > 0 && <p className="mb-2 text-sm text-warn-700">{t(lang, "search.loose")}</p>}
        {(result?.unknownExcluded ?? 0) + filtered.unknownExcluded > 0 && (
          <p className="mb-2 text-sm text-slate-600" data-testid="unknown-excluded">
            ? {t(lang, "search.unknownExcluded", { n: (result?.unknownExcluded ?? 0) + filtered.unknownExcluded })}
          </p>
        )}

        {nActive > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-600">{t(lang, "filters.active")}:</span>
            {FACETS.flatMap((f) => [
              ...(filters.sel[f] ?? []).map((v) => (
                <button key={`s${f}${v}`} type="button" className="chip" onClick={() => toggle(f, v)} aria-label={t(lang, "search.removeChip", { x: facetLabel(tax, f, v, lang) })}>
                  {t(lang, `facet.${f}`)}: {facetLabel(tax, f, v, lang)} ✕
                </button>
              )),
              ...(filters.not[f] ?? []).map((v) => (
                <button key={`n${f}${v}`} type="button" className="chip !border-err-700/40 !bg-err-50" onClick={() => toggleNot(f, v)}>
                  {t(lang, "filters.excluded")} {facetLabel(tax, f, v, lang)} ✕
                </button>
              )),
            ])}
            {filters.num.map((n) => (
              <button key={`${n.k}${n.op}${n.v}`} type="button" className="chip" onClick={() => removeRelax("num", `${n.k}:${n.op}:${n.v}`)}>
                {t(lang, "filters.supplyAt")}: {fmtNum(lang, n.v)} V ✕
              </button>
            ))}
            <button type="button" className="text-teal-600 underline" onClick={() => setFilters(emptyFilters())}>
              {t(lang, "filters.reset")}
            </button>
          </div>
        )}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-navy-900" aria-live="polite" data-testid="result-count">
            {list.length === 1 ? t(lang, "search.resultsOne") : t(lang, "search.results", { n: list.length })}
          </p>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600" htmlFor="sort">
              {t(lang, "sort.label")}
            </label>
            <select id="sort" value={sort} onChange={(e) => setParams((p) => (e.target.value === "relevance" ? p.delete("sort") : p.set("sort", e.target.value)))} className="!py-1 text-sm">
              {["relevance", "id", "name", "difficulty"].map((s) => (
                <option key={s} value={s}>
                  {t(lang, `sort.${s}` as "sort.id")}
                </option>
              ))}
            </select>
            <div className="flex rounded-lg border border-slate-300 bg-surface p-0.5" role="group" aria-label="view">
              {(["cards", "table"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} className={`rounded-md px-2.5 py-1 text-sm ${view === v ? "bg-brand-600 text-white" : "text-slate-700"}`} onClick={() => setParams((p) => (v === "cards" ? p.delete("view") : p.set("view", v)))}>
                  {t(lang, `view.${v}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {list.length === 0 && (
          <div className="card p-4" data-testid="no-results">
            <p className="font-semibold">{nActive ? t(lang, "filters.zero") : t(lang, "search.none")}</p>
            {result && result.suggestions.length > 0 && (
              <p className="mt-2">
                {t(lang, "search.didYouMean")}{" "}
                {result.suggestions.map((s, i) => (
                  <span key={s}>
                    {i > 0 && ", "}
                    <Link href={`/${lang}/modules?q=${encodeURIComponent(s)}`}>{s}</Link>
                  </span>
                ))}
              </p>
            )}
            {relax.length > 0 && (
              <div className="mt-2">
                <p>{t(lang, "filters.relax")}</p>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {relax.slice(0, 5).map((r) => (
                    <li key={`${r.facet}${r.value}`}>
                      <button type="button" className="btn !min-h-8 !py-1" onClick={() => removeRelax(r.facet, r.value)}>
                        {t(lang, "filters.relaxItem", { x: r.facet === "num" ? r.value : facetLabel(tax, r.facet, r.value, lang), n: r.count })}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(filters.sel.logic?.length || supplyNum) && <p className="mt-2 text-sm text-slate-600">⚡ {t(lang, "filters.electricalKept")}</p>}
          </div>
        )}

        {view === "cards" ? (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="results">
            {list.map((m) => (
              <ModuleCard key={m.id} m={m} lang={lang} cat={cat} hit={hitById.get(m.id)} fav={fav.has(m.id)} inCompare={cmp.list.includes(m.id)} onCompare={() => cmp.toggle(m.id)} />
            ))}
          </ul>
        ) : (
          <div className="card overflow-x-auto">
            <table className="tbl" data-testid="results-table">
              <thead>
                <tr>
                  {(["id", "name", "measures", "bus", "address", "supply", "logic", "esphome", "certainty"] as const).map((c) => (
                    <th key={c} scope="col">
                      {t(lang, `col.${c}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m.id} data-id={m.id}>
                    <td className="font-mono whitespace-nowrap">{m.id}</td>
                    <td>
                      <Link href={`/${lang}/modules/${m.id}`}>{m.names[lang]}</Link>
                      {m.origin === "research" && <span className="badge badge-research ml-1">🔬</span>}
                    </td>
                    <td>{m.q.map((x) => tax.quantities[x]?.[lang] ?? x).join(", ")}</td>
                    <td>{m.bus.map((x) => tax.buses[x]?.[lang] ?? x).join(", ")}</td>
                    <td className="font-mono text-xs">{m.addresses.map((a) => a.v).join(" / ")}</td>
                    <td className="whitespace-nowrap">{m.supplyState === "na" ? "–" : m.supply ? `${fmtNum(lang, m.supply.min)}–${fmtNum(lang, m.supply.max)} V` : "?"}</td>
                    <td className="whitespace-nowrap">{m.logic === "unknown" ? "?" : `${fmtNum(lang, Number(m.logic))} V`}</td>
                    <td className="font-mono text-xs">{m.esphome.platforms.join(", ") || tax.esphomeSupport[m.esphome.support]?.[lang]}</td>
                    <td>{tax.certainty[m.certainty]?.[lang]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {q && (
          <section className="mt-8" aria-labelledby="docs-h">
            <h2 id="docs-h" className="mb-2 text-lg font-semibold text-navy-900">
              {t(lang, "search.docs")}
            </h2>
            {!docs ? (
              <p className="text-sm text-slate-600">{t(lang, "common.loading")}</p>
            ) : docHits.length === 0 ? (
              <p className="text-sm text-slate-600">{t(lang, "search.docsNone")}</p>
            ) : (
              <ul className="space-y-2" data-testid="doc-results">
                {docHits.map((d) => (
                  <li key={d.id} className="card p-3">
                    <Link href={`/${lang}${d.href}`} className="font-semibold">
                      {l(lang, d.title)}
                    </Link>
                    {d.page && <span className="badge badge-info ml-2">📘 {t(lang, "guide.page", { p: d.page })}</span>}
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{l(lang, d.text)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function ModuleCard({ m, lang, cat, hit, fav, inCompare, onCompare }: { m: Mod; lang: Lang; cat: ClientCatalog; hit?: Hit; fav: boolean; inCompare: boolean; onCompare: () => void }) {
  const tax = cat.taxonomy;
  return (
    <li className="card flex flex-col p-4" data-id={m.id} data-q={m.q.join(" ")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="font-mono text-xs text-slate-500">{m.id}</span>
          {fav && (
            <span className="ml-1 text-gold-500" aria-label="★">
              ★
            </span>
          )}
          <h3 className="leading-snug font-semibold">
            <Link href={`/${lang}/modules/${m.id}`} className="text-navy-900">
              {m.names[lang]}
            </Link>
          </h3>
        </div>
        {m.origin === "research" ? (
          <span className="badge badge-research" title={t(lang, "origin.researchLong")}>
            🔬 {t(lang, "common.new")}
          </span>
        ) : (
          <span className="badge badge-info" title={t(lang, "origin.publicationLong", { p: m.page ?? "" })}>
            📘 {m.page}.
          </span>
        )}
      </div>
      <p className="mt-1 line-clamp-3 text-sm text-slate-700">{m.text.description[lang]}</p>
      <div className="mt-2 flex flex-wrap gap-1 text-xs">
        {m.bus.map((b) => (
          <span key={b} className="badge badge-muted">
            {tax.buses[b]?.[lang] ?? b}
          </span>
        ))}
        {m.addresses.slice(0, 2).map((a) => (
          <span key={a.v} className="badge badge-muted font-mono">
            {a.v}
          </span>
        ))}
        {m.logic === "5" && <span className="badge badge-err">⚠ 5 V</span>}
        {m.logic === "unknown" && <span className="badge badge-muted">? logic</span>}
        {m.certainty === "needs-check" && <span className="badge badge-warn">⚠ {t(lang, "cert.needs-check")}</span>}
      </div>
      {hit && hit.why.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          <span className="sr-only">{t(lang, "search.why")}: </span>↳ {hit.why.slice(0, 3).map((w) => whyText(cat, lang, w)).join(" · ")}
        </p>
      )}
      <div className="mt-auto flex gap-2 pt-3">
        <button type="button" className={`btn !min-h-8 !py-1 text-xs ${inCompare ? "btn-primary" : ""}`} aria-pressed={inCompare} onClick={onCompare}>
          ⇄ {inCompare ? t(lang, "module.inCompare") : t(lang, "module.compare")}
        </button>
      </div>
    </li>
  );
}
