"use client";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { t, type DictKey } from "@/lib/i18n";
import type { ClientCatalog } from "@/lib/client-catalog";
import { REFERENCE_BOARD, addModule, bomMarkdown, changeBoard, checkPlan, emptyPlan, generateYaml, pinMap, signalsOf, wiringCsv, type Plan } from "@/lib/planner";
import { useCatalog } from "./useCatalog";
import { usePlanStore, useMounted } from "./storage";
import { CopyButton, download } from "./CopyButton";

type Mod = ClientCatalog["modules"][number];
const isPlan = (x: unknown): x is Plan => !!x && typeof x === "object" && typeof (x as Plan).board === "string" && Array.isArray((x as Plan).items) && Array.isArray((x as Plan).i2c);

export function Planner({ lang }: { lang: Lang }) {
  const { cat } = useCatalog();
  const mounted = useMounted();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const store = usePlanStore<Plan | null>(null);
  const [query, setQuery] = useState("");
  const handled = useRef(false);

  const mods = useMemo(() => new Map<string, Mod>((cat?.modules ?? []).map((m) => [m.id, m])), [cat]);
  const plan: Plan = useMemo(() => (isPlan(store.plan) ? store.plan : emptyPlan(REFERENCE_BOARD, cat?.pinouts)), [store.plan, cat]);
  const save = (p: Plan) => {
    store.save(p);
    const q = new URLSearchParams(params?.toString());
    q.set("board", p.board);
    q.delete("add");
    q.delete("project");
    router.replace(`${pathname}?${q}`, { scroll: false });
    setTimeout(() => window.dispatchEvent(new Event("atlas:urlchange")), 0);
  };

  // URL → plan: ?board=…, ?add=M005, ?project=P01 (once per load)
  useEffect(() => {
    if (!cat || !mounted || handled.current) return;
    handled.current = true;
    let p = plan;
    const board = params?.get("board");
    const add = params?.get("add");
    const project = params?.get("project");
    if (project) {
      const pr = cat.projects.find((x) => x.id === project);
      if (pr) {
        p = emptyPlan(REFERENCE_BOARD, cat.pinouts);
        for (const x of pr.modules) if (!x.optional) for (let i = 0; i < x.qty; i++) { const m = mods.get(x.id); if (m) p = addModule(p, m, cat.pinouts, mods); }
      }
    }
    if (board && board !== p.board && cat.boards.some((b) => b.id === board)) p = changeBoard(p, board, mods, cat.pinouts);
    if (add && mods.has(add)) p = addModule(p, mods.get(add)!, cat.pinouts, mods);
    save(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, mounted]);

  const result = useMemo(() => (cat ? checkPlan(plan, mods, cat.pinouts) : null), [plan, mods, cat]);
  if (!cat || !mounted || !result) return <p aria-busy="true">{t(lang, "search.loading")}</p>;

  const board = cat.boards.find((b) => b.id === plan.board);
  const po = cat.pinouts[plan.board];
  const gpios = po ? [...pinMap(po).keys()].sort((a, b) => a - b) : Array.from({ length: 49 }, (_, i) => i);
  const yaml = result.canGenerate ? generateYaml(plan, mods) : null;
  const errors = result.checks.filter((c) => c.level === "error").length;

  const update = (fn: (p: Plan) => Plan) => save(fn(structuredClone(plan)));
  const pinSelect = (value: number | null, onChange: (v: number | null) => void, label: string) => (
    <select aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} className="!py-1 font-mono text-sm">
      <option value="">{t(lang, "planner.unassigned")}</option>
      {gpios.map((g) => {
        const fl = po ? pinMap(po).get(g)?.[5] ?? [] : [];
        const risky = fl.filter((f) => ["flash", "strap", "usb", "uart0", "psram", "rgb"].includes(f));
        return (
          <option key={g} value={g}>
            GPIO{g}
            {risky.length ? ` ⚠ ${risky.join(", ")}` : ""}
            {fl.includes("inonly") ? " (in)" : ""}
          </option>
        );
      })}
    </select>
  );
  const addById = (id: string) => {
    const m = mods.get(id);
    if (m) save(addModule(plan, m, cat.pinouts, mods));
    setQuery("");
  };
  const matchId = (q: string) => {
    const s = q.trim().toLowerCase();
    if (!s) return null;
    const exact = cat.modules.find((m) => m.id.toLowerCase() === s || s.startsWith(m.id.toLowerCase() + " ") || m.name.toLowerCase() === s);
    return exact?.id ?? cat.modules.find((m) => `${m.id} ${m.names[lang]}`.toLowerCase().includes(s))?.id ?? null;
  };
  const usesI2c = plan.items.some((it) => mods.get(it.id)?.bus.includes("i2c"));
  const usesSpi = plan.items.some((it) => mods.get(it.id)?.bus.includes("spi"));
  const base = `${plan.board}-plan`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-4">
        <div className="card flex flex-wrap items-end gap-3 p-4">
          <div className="w-full sm:w-auto">
            <label htmlFor="board" className="block text-sm font-semibold">
              {t(lang, "planner.board")}
            </label>
            <select id="board" className="w-full sm:w-auto" value={plan.board} onChange={(e) => save(changeBoard(plan, e.target.value, mods, cat.pinouts))} data-testid="board-select">
              {cat.boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.id === REFERENCE_BOARD ? " ★" : cat.pinouts[b.pinout ?? ""] && cat.pinouts[b.pinout ?? ""].interactive !== false ? "" : " (?)"}
                </option>
              ))}
            </select>
          </div>
          <form
            className="flex min-w-64 flex-1 items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const id = matchId(query);
              if (id) addById(id);
            }}
          >
            <div className="min-w-0 flex-1">
              <label htmlFor="add" className="block text-sm font-semibold">
                {t(lang, "planner.addModule")}
              </label>
              <input id="add" type="text" list="mods" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(lang, "planner.addPlaceholder")} className="w-full" data-testid="add-module" />
              <datalist id="mods">
                {cat.modules.map((m) => (
                  <option key={m.id} value={`${m.id} ${m.names[lang]}`} />
                ))}
              </datalist>
            </div>
            <button type="submit" className="btn btn-primary">
              + {t(lang, "planner.addModule")}
            </button>
          </form>
        </div>

        {plan.board !== REFERENCE_BOARD && (
          <div className="rounded-lg border-l-4 border-warn-700/40 bg-warn-50 p-3 text-sm" data-testid="ref-only">
            ⚠ {t(lang, "planner.refOnly", { board: cat.boards.find((b) => b.id === REFERENCE_BOARD)?.name ?? REFERENCE_BOARD })}
          </div>
        )}

        {(usesI2c || usesSpi) && (
          <div className="card p-4">
            <h2 className="mb-2 font-semibold">{t(lang, "facet.bus")}</h2>
            <div className="flex flex-wrap gap-4">
              {usesI2c &&
                plan.i2c.map((b, i) => (
                  <fieldset key={i} className="rounded-lg border border-slate-200 p-2">
                    <legend className="px-1 text-sm font-semibold">
                      {i === 0 ? t(lang, "planner.firstBus") : t(lang, "planner.secondBus")} (I²C {i + 1})
                    </legend>
                    <div className="flex gap-2 text-sm">
                      <span>SDA {pinSelect(b.sda, (v) => update((p) => ((p.i2c[i].sda = v), p)), `I²C ${i + 1} SDA`)}</span>
                      <span>SCL {pinSelect(b.scl, (v) => update((p) => ((p.i2c[i].scl = v), p)), `I²C ${i + 1} SCL`)}</span>
                    </div>
                  </fieldset>
                ))}
              {usesSpi && (
                <fieldset className="rounded-lg border border-slate-200 p-2">
                  <legend className="px-1 text-sm font-semibold">SPI</legend>
                  <div className="flex flex-wrap gap-2 text-sm">
                    {(["clk", "miso", "mosi"] as const).map((k) => (
                      <span key={k}>
                        {k.toUpperCase()} {pinSelect(plan.spi[k], (v) => update((p) => ((p.spi[k] = v), p)), `SPI ${k}`)}
                      </span>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          </div>
        )}

        {plan.items.length === 0 ? (
          <p className="card p-4 text-slate-600">{t(lang, "planner.empty")}</p>
        ) : (
          <ul className="space-y-3" data-testid="plan-items">
            {plan.items.map((it, idx) => {
              const m = mods.get(it.id);
              if (!m) return null;
              const sigs = signalsOf(m);
              const own = sigs.filter((s) => !["i2c-sda", "i2c-scl", "spi-clk", "spi-miso", "spi-mosi"].includes(s.kind));
              const itemChecks = result.checks.filter((c) => c.uid === it.uid);
              return (
                <li key={it.uid} className="card p-4" data-uid={it.uid} data-module={m.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs text-slate-500">{m.id}</span>{" "}
                      <Link href={`/${lang}/modules/${m.id}`} className="font-semibold">
                        {m.names[lang]}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1 text-xs">
                        {m.bus.map((b) => (
                          <span key={b} className="badge badge-muted">
                            {cat.taxonomy.buses[b]?.[lang] ?? b}
                          </span>
                        ))}
                        {m.wiring.status === "needs-check" && <span className="badge badge-warn">⚠ {t(lang, "planner.needsCheck")}</span>}
                      </div>
                    </div>
                    <button type="button" className="btn !min-h-8 !py-1 text-xs" onClick={() => update((p) => ({ ...p, items: p.items.filter((x) => x.uid !== it.uid) }))}>
                      ✕ {t(lang, "planner.remove")}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm">
                    {m.bus.includes("i2c") && (
                      <>
                        {plan.i2c.length > 1 && (
                          <label className="flex items-center gap-1">
                            {t(lang, "planner.bus")}
                            <select value={it.bus} onChange={(e) => update((p) => ((p.items[idx].bus = Number(e.target.value)), p))} className="!py-1" data-testid="bus-select">
                              {plan.i2c.map((_, i) => (
                                <option key={i} value={i}>
                                  I²C {i + 1}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        {m.addresses.length > 0 && (
                          <label className="flex items-center gap-1">
                            {t(lang, "planner.address")}
                            <select value={it.addr ?? ""} onChange={(e) => update((p) => ((p.items[idx].addr = e.target.value), p))} className="!py-1 font-mono" data-testid="addr-select">
                              {[...new Set(m.addresses.flatMap((a) => a.all))].map((a) => (
                                <option key={a} value={a}>
                                  {a}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </>
                    )}
                    {own.map((s) => (
                      <label key={s.name} className="flex items-center gap-1">
                        <span className="font-mono">{s.name}</span>
                        {pinSelect(it.pins[s.name] ?? null, (v) => update((p) => ((p.items[idx].pins[s.name] = v), p)), `${m.id} ${s.name}`)}
                      </label>
                    ))}
                    {sigs.length === 0 && <span className="text-slate-600">{t(lang, "planner.noPins")}</span>}
                  </div>
                  {itemChecks.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm">
                      {itemChecks.map((c, i) => (
                        <CheckLine key={i} lang={lang} c={c} />
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="card p-4" aria-live="polite" data-testid="checks">
          <h2 className="mb-2 font-semibold">{t(lang, "planner.checks")}</h2>
          {result.needsCheck && (
            <p className="mb-2 rounded-lg bg-warn-50 p-2 text-sm font-semibold text-warn-700" data-testid="needs-check">
              ⚠ {t(lang, "planner.needsCheck")} – {t(lang, "planner.needsCheckText")}
            </p>
          )}
          {result.checks.filter((c) => !c.uid).length === 0 && errors === 0 && !result.needsCheck ? (
            <p className="text-ok-600" data-testid="checks-ok">
              ✓ {t(lang, "planner.ok")}
            </p>
          ) : (
            <ul className="space-y-1 text-sm">
              {result.checks
                .filter((c) => !c.uid)
                .map((c, i) => (
                  <CheckLine key={i} lang={lang} c={c} />
                ))}
            </ul>
          )}
          {result.rails.length > 0 && (
            <p className="mt-2 text-xs text-slate-600">
              {t(lang, "planner.rails")}: {result.rails.join(", ")}
            </p>
          )}
        </div>
        <div className="card p-4">
          <h2 className="mb-2 font-semibold">{t(lang, "planner.export")}</h2>
          <div className="flex flex-col gap-2">
            <button type="button" className="btn" disabled={!plan.items.length} onClick={() => download(`${base}-bom.md`, bomMarkdown(plan, mods, board?.name ?? plan.board, lang), "text/markdown")}>
              ⬇ {t(lang, "planner.exportBom")}
            </button>
            <button type="button" className="btn" disabled={!plan.items.length} onClick={() => download(`${base}-wiring.csv`, wiringCsv(plan, mods), "text/csv")}>
              ⬇ {t(lang, "planner.exportWiring")}
            </button>
            <button type="button" className="btn" disabled={!yaml} onClick={() => yaml && download(`${base}.yaml`, yaml, "text/yaml")} data-testid="export-yaml">
              ⬇ {t(lang, "planner.exportYaml")}
            </button>
            <button type="button" className="btn" onClick={() => download(`${base}.json`, JSON.stringify({ kind: "esp32-atlas-plan", version: 1, plan }, null, 2), "application/json")}>
              ⬇ {t(lang, "planner.exportPlan")}
            </button>
            <label className="btn cursor-pointer">
              ⬆ {t(lang, "planner.importPlan")}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const d = JSON.parse(await f.text());
                    const p = d?.plan ?? d;
                    if (isPlan(p)) save(p);
                  } catch {
                    /* ignore invalid file */
                  }
                  e.target.value = "";
                }}
              />
            </label>
            <button type="button" className="btn" onClick={() => save(emptyPlan(plan.board, cat.pinouts))}>
              ✕ {t(lang, "planner.clear")}
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:col-span-2" data-testid="yaml-area">
        {yaml ? (
          <div className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{t(lang, "planner.yamlTitle")}</h2>
              <CopyButton text={yaml} label={t(lang, "common.copy")} done={t(lang, "common.copied")} />
            </div>
            <p className="mt-1 text-sm text-slate-600">{t(lang, "planner.yamlNote")}</p>
            <pre className="code mt-2" data-testid="yaml">
              {yaml}
            </pre>
          </div>
        ) : (
          plan.items.length > 0 && (
            <p className="text-sm text-slate-600" data-testid="no-yaml">
              ℹ {result.needsCheck ? t(lang, "planner.needsCheckText") : t(lang, "planner.fixErrors")}
            </p>
          )
        )}
      </div>
    </div>
  );
}

function CheckLine({ lang, c }: { lang: Lang; c: { level: string; key: DictKey; vars: Record<string, string | number> } }) {
  const icon = c.level === "error" ? "⛔" : c.level === "warning" ? "⚠" : "ℹ";
  const cls = c.level === "error" ? "text-err-700" : c.level === "warning" ? "text-warn-700" : "text-slate-700";
  return (
    <li className={cls} data-level={c.level} data-key={c.key}>
      <span aria-hidden>{icon}</span> <span className="sr-only">{c.level}: </span>
      {t(lang, c.key, c.vars)}
    </li>
  );
}
