"use client";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { t, fmtNum, fmtVal } from "@/lib/i18n";
import { compareParams, factRow, parseCompareIds, type CompareRow } from "@/lib/compare";
import { useCatalog } from "./useCatalog";
import { useCompareList, useMounted } from "./storage";
import { CopyButton } from "./CopyButton";

export function Compare({ lang }: { lang: Lang }) {
  const { cat } = useCatalog();
  const mounted = useMounted();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const stored = useCompareList();
  const [add, setAdd] = useState("");
  const synced = useRef(false);
  const onlyDiff = params?.get("diff") === "1";

  const ids = useMemo(() => (cat ? parseCompareIds(params?.get("ids"), (id) => cat.modules.some((m) => m.id === id)) : []), [cat, params]);

  const setUrl = (next: string[], diff = onlyDiff) => {
    const q = new URLSearchParams(params?.toString());
    if (next.length) q.set("ids", next.join(","));
    else q.delete("ids");
    if (diff) q.set("diff", "1");
    else q.delete("diff");
    router.replace(`${pathname}${q.size ? `?${q}` : ""}`, { scroll: false });
    stored.set(next);
    setTimeout(() => window.dispatchEvent(new Event("atlas:urlchange")), 0);
  };
  // URL wins (shared links reproduce the comparison); without ?ids the stored list is used
  useEffect(() => {
    if (!cat || !mounted || synced.current) return;
    synced.current = true;
    if (!params?.get("ids") && stored.list.length) setUrl(stored.list);
    else if (ids.length) stored.set(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, mounted]);

  if (!cat || !mounted) return <p aria-busy="true">{t(lang, "search.loading")}</p>;
  const mods = ids.map((id) => cat.modules.find((m) => m.id === id)!);
  const tax = cat.taxonomy;
  const keys = cat.params.keys;

  const supply = (m: (typeof mods)[number]) => (m.supplyState === "na" ? t(lang, "elec.supply.na") : m.supply ? fmtVal(lang, [m.supply.min, m.supply.max], "V") : `? ${t(lang, "elec.supply.unknown")}`);
  const facts: CompareRow[] = mods.length
    ? [
        factRow(t(lang, "elec.supply"), mods.map(supply)),
        factRow(t(lang, "elec.logic"), mods.map((m) => (m.logic === "unknown" ? `? ${t(lang, "common.unknown")}` : `${fmtNum(lang, Number(m.logic))} V`))),
        factRow(t(lang, "facet.bus"), mods.map((m) => m.bus.map((b) => tax.buses[b]?.[lang] ?? b).join(", "))),
        factRow(t(lang, "module.addresses"), mods.map((m) => m.addresses.map((a) => a.v).join(" / ") || "–")),
        factRow(t(lang, "facet.q"), mods.map((m) => m.q.map((x) => tax.quantities[x]?.[lang] ?? x).join(", "))),
        factRow(t(lang, "module.esphomePlatforms"), mods.map((m) => m.esphome.platforms.join(", ") || tax.esphomeSupport[m.esphome.support]?.[lang] || "–")),
        factRow(t(lang, "facet.diff"), mods.map((m) => t(lang, `diff.${Math.min(3, Math.max(1, m.difficulty))}` as "diff.1"))),
        factRow(t(lang, "facet.cert"), mods.map((m) => t(lang, `cert.${m.certainty}`))),
      ]
    : [];
  const paramRows = compareParams(mods, keys);
  const rows = [...facts, ...paramRows].filter((r) => !onlyDiff || r.differs);
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const s = add.trim().toLowerCase();
            const m = cat.modules.find((x) => x.id.toLowerCase() === s || `${x.id} ${x.names[lang]}`.toLowerCase() === s) ?? cat.modules.find((x) => `${x.id} ${x.names[lang]}`.toLowerCase().includes(s));
            if (m && !ids.includes(m.id) && ids.length < 4) setUrl([...ids, m.id]);
            setAdd("");
          }}
        >
          <div>
            <label htmlFor="cmp-add" className="block text-sm font-semibold">
              {t(lang, "compare.add")}
            </label>
            <input id="cmp-add" type="text" list="cmp-mods" value={add} onChange={(e) => setAdd(e.target.value)} disabled={ids.length >= 4} className="w-72 max-w-full" />
            <datalist id="cmp-mods">
              {cat.modules.map((m) => (
                <option key={m.id} value={`${m.id} ${m.names[lang]}`} />
              ))}
            </datalist>
          </div>
          <button type="submit" className="btn btn-primary" disabled={ids.length >= 4}>
            +
          </button>
        </form>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={onlyDiff} onChange={(e) => setUrl(ids, e.target.checked)} data-testid="only-diff" />
          {t(lang, "compare.onlyDiff")}
        </label>
        {ids.length >= 2 && <CopyButton text={shareUrl} label={t(lang, "compare.share")} done={t(lang, "common.copied")} />}
      </div>
      {ids.length >= 4 && <p className="mb-2 text-sm text-slate-600">{t(lang, "compare.max")}</p>}
      {ids.length < 2 && <p className="card mb-4 p-4 text-slate-600">{t(lang, "compare.empty")}</p>}
      {mods.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="tbl" data-testid="compare-table">
            <thead>
              <tr>
                <th scope="col" className="min-w-40"></th>
                {mods.map((m) => (
                  <th key={m.id} scope="col" className="min-w-44">
                    <Link href={`/${lang}/modules/${m.id}`}>{m.names[lang]}</Link>
                    <div className="flex items-center gap-2 text-xs font-normal">
                      <span className="font-mono text-slate-500">{m.id}</span>
                      <button type="button" className="text-err-700 underline" onClick={() => setUrl(ids.filter((x) => x !== m.id))}>
                        {t(lang, "compare.remove")}
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} data-row={r.key} data-differs={r.differs}>
                  <th scope="row">{r.kind === "param" ? keys[r.key]?.[lang] ?? r.key : r.key}</th>
                  {r.cells.map((c, i) => {
                    if (r.kind === "fact") return <td key={i}>{c.text}</td>;
                    const p = c.param;
                    const def = keys[r.key];
                    const value = !p ? "–" : p.st === "unknown" || p.st === "na" || p.st === "unsupported" ? t(lang, `status.${p.st}`) : typeof p.v === "number" || Array.isArray(p.v) ? fmtVal(lang, p.v, def?.unit) : String(p.v);
                    return (
                      <td key={i} className={c.best ? "bg-ok-50 font-semibold" : ""} data-best={c.best ? "1" : undefined}>
                        {value}
                        {c.best && <span className="badge badge-ok ml-1">★ {t(lang, "compare.best")}</span>}
                        {p && c.uncertain && def?.better && (
                          <span className="block text-xs text-slate-500" title={t(lang, "compare.uncertain")}>
                            ≈ {t(lang, `status.${p.st}`)} – {t(lang, "compare.uncertain")}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
