"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import type { Lang, Pinout as PinoutT, PinTuple } from "@/lib/types";
import { t, l, type DictKey } from "@/lib/i18n";

const FLAG_ORDER = ["strap", "flash", "inonly", "nopull", "usb", "uart0", "rgb", "psram", "wrover", "jtag", "xtal", "boot", "adc1", "adc2", "touch"];
const TYPE_FILL: Record<PinTuple[3], string> = { P: "#c0392b", G: "#1f2937", I: "#7c5cff", IO: "#2b8a9e", NC: "#9ca3af" };
const pinKey = (header: string, no: number) => `${header}-${no}`;
const warnFlag = (f: string[]) => f.some((x) => ["strap", "flash", "usb", "uart0", "psram", "wrover", "rgb"].includes(x));

export function flagLabel(lang: Lang, f: string) {
  return t(lang, `flag.${f}` as DictKey);
}

/**
 * Interactive pinout: one data model drives the SVG and the table. Selecting a pin in either view
 * highlights it in the other and is kept in the URL (?pin=J3-21), so links and language switches keep it.
 */
export function Pinout({ p, lang }: { p: PinoutT; lang: Lang }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const sel = params?.get("pin") ?? null;
  const filter = params?.get("hl") ?? "";
  const rows = useMemo(
    () => [...p.headers.left.pins.map((x) => ({ header: p.headers.left.name, side: "left" as const, pin: x })), ...p.headers.right.pins.map((x) => ({ header: p.headers.right.name, side: "right" as const, pin: x }))],
    [p],
  );
  const flagsPresent = useMemo(() => FLAG_ORDER.filter((f) => rows.some((r) => r.pin[5].includes(f))), [rows]);
  const selected = rows.find((r) => pinKey(r.header, r.pin[0]) === sel);
  const tableRef = useRef<HTMLTableSectionElement>(null);

  const set = (k: string, v: string | null) => {
    const q = new URLSearchParams(params?.toString());
    if (v) q.set(k, v);
    else q.delete(k);
    router.replace(`${pathname}${q.size ? `?${q}` : ""}`, { scroll: false });
    setTimeout(() => window.dispatchEvent(new Event("atlas:urlchange")), 0);
  };
  useEffect(() => {
    if (!sel) return;
    tableRef.current?.querySelector(`[data-pin="${sel}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [sel]);

  const matchesFilter = (pin: PinTuple) => {
    if (!filter) return true;
    if (filter.startsWith("type:")) return pin[3] === filter.slice(5);
    return pin[5].includes(filter);
  };

  const n = Math.max(p.headers.left.pins.length, p.headers.right.pins.length);
  const step = 26;
  const top = 70;
  const H = top + n * step + 40;
  const W = 420;
  const bx = 130;
  const bw = W - 2 * bx;

  const pinEl = (r: (typeof rows)[number], i: number) => {
    const [no, label, gpio, type, , flags] = r.pin;
    const key = pinKey(r.header, no);
    const isSel = key === sel;
    const dim = !matchesFilter(r.pin);
    const x = r.side === "left" ? bx + 14 : bx + bw - 14;
    const y = top + i * step;
    const tx = r.side === "left" ? bx - 8 : bx + bw + 8;
    const name = gpio !== null ? `GPIO${gpio}` : label;
    return (
      <g
        key={key}
        role="button"
        tabIndex={0}
        aria-pressed={isSel}
        aria-label={`${r.header} ${t(lang, "pin.no")} ${no}: ${label}${gpio !== null ? `, GPIO${gpio}` : ""}. ${t(lang, `pin.type.${type}` as DictKey)}${flags.length ? ". " + flags.map((f) => flagLabel(lang, f)).join(", ") : ""}`}
        onClick={() => set("pin", isSel ? null : key)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            set("pin", isSel ? null : key);
          }
        }}
        className="cursor-pointer focus:outline-none"
        opacity={dim ? 0.25 : 1}
        data-pin={key}
      >
        <rect x={r.side === "left" ? 4 : bx + bw - 4 + 4} y={y - 11} width={r.side === "left" ? bx + 6 : W - bx - bw - 6} height={22} fill={isSel ? "var(--color-gold-100)" : "transparent"} rx={4} />
        {type === "P" || type === "G" ? (
          <rect x={x - 7} y={y - 7} width={14} height={14} fill={TYPE_FILL[type]} stroke={isSel ? "#e3a635" : "#fff"} strokeWidth={isSel ? 3 : 1.5} />
        ) : type === "I" ? (
          <polygon points={`${x},${y - 8} ${x + 8},${y + 6} ${x - 8},${y + 6}`} fill={TYPE_FILL[type]} stroke={isSel ? "#e3a635" : "#fff"} strokeWidth={isSel ? 3 : 1.5} />
        ) : (
          <circle cx={x} cy={y} r={7} fill={TYPE_FILL[type]} stroke={isSel ? "#e3a635" : "#fff"} strokeWidth={isSel ? 3 : 1.5} />
        )}
        {warnFlag(flags) && <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fill="#fff" fontWeight="bold">!</text>}
        <text x={tx} y={y + 4} textAnchor={r.side === "left" ? "end" : "start"} fontSize="12" fontFamily="ui-monospace, monospace" fill="var(--color-navy-900)" fontWeight={isSel ? 700 : 500}>
          {name}
        </text>
        <text x={r.side === "left" ? bx + 28 : bx + bw - 28} y={y + 4} textAnchor={r.side === "left" ? "start" : "end"} fontSize="9" fill="#cbd5e1">
          {no}
        </text>
      </g>
    );
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label htmlFor="hl" className="text-sm font-semibold">
          {t(lang, "pin.filter")}
        </label>
        <select id="hl" value={filter} onChange={(e) => set("hl", e.target.value || null)} className="max-w-full min-w-0 !py-1 text-sm">
          <option value="">{t(lang, "pin.filter.all")}</option>
          {(["IO", "I", "P", "G"] as const).map((ty) => (
            <option key={ty} value={`type:${ty}`}>
              {t(lang, `pin.type.${ty}`)}
            </option>
          ))}
          {flagsPresent.map((f) => (
            <option key={f} value={f}>
              {flagLabel(lang, f)}
            </option>
          ))}
        </select>
        {sel && (
          <button type="button" className="btn !min-h-8 !py-1" onClick={() => set("pin", null)}>
            ✕ {t(lang, "pin.clear")}
          </button>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div className="card overflow-x-auto p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[420px]" role="group" aria-label={`${p.title} – ${t(lang, "boards.pinout")}`}>
            <rect x={bx} y={20} width={bw} height={H - 30} rx={10} fill="#163a55" />
            <rect x={bx + 30} y={34} width={bw - 60} height={60} rx={4} fill="#c7d2da" />
            <text x={W / 2} y={70} textAnchor="middle" fontSize="11" fill="#0f2a40" fontWeight="bold">
              {p.title.split(" (")[0]}
            </text>
            <text x={bx + 6} y={top - 18} fontSize="10" fill="#e3a635">
              {p.headers.left.name}
            </text>
            <text x={bx + bw - 6} y={top - 18} fontSize="10" fill="#e3a635" textAnchor="end">
              {p.headers.right.name}
            </text>
            {p.usb.map((u, i) => (
              <g key={i}>
                <rect x={bx + u.x * bw - 22} y={H - 22} width={44} height={16} rx={3} fill="#9ca3af" />
                <text x={bx + u.x * bw} y={H - 11} textAnchor="middle" fontSize="8" fill="#0f2a40">
                  USB
                </text>
              </g>
            ))}
            {p.headers.left.pins.map((x, i) => pinEl({ header: p.headers.left.name, side: "left", pin: x }, i))}
            {p.headers.right.pins.map((x, i) => pinEl({ header: p.headers.right.name, side: "right", pin: x }, i))}
          </svg>
          <ul className="mt-2 flex flex-wrap gap-3 px-2 text-xs text-slate-700" aria-label={t(lang, "pin.legend")}>
            <li><span style={{ color: TYPE_FILL.P }}>■</span> {t(lang, "pin.type.P")}</li>
            <li>■ {t(lang, "pin.type.G")}</li>
            <li><span style={{ color: TYPE_FILL.I }}>▲</span> {t(lang, "pin.type.I")}</li>
            <li><span style={{ color: TYPE_FILL.IO }}>●</span> {t(lang, "pin.type.IO")}</li>
            <li>! {t(lang, "flag.strap")} / USB / UART0 / flash</li>
          </ul>
        </div>
        <div className="min-w-0">
          <div className="card mb-3 p-3" aria-live="polite" data-testid="pin-detail">
            {selected ? (
              <>
                <div className="text-sm text-slate-500">{t(lang, "pin.selected")}</div>
                <div className="text-lg font-semibold">
                  {selected.header} · {selected.pin[0]} · <span className="font-mono">{selected.pin[1]}</span>
                  {selected.pin[2] !== null && <span className="ml-2 font-mono text-teal-600">GPIO{selected.pin[2]}</span>}
                </div>
                <p className="text-sm text-slate-700">{selected.pin[4]}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {selected.pin[5].map((f) => (
                    <li key={f}>
                      {warnFlag([f]) ? "⚠" : "•"} {flagLabel(lang, f)}{" "}
                      {p.flagSources[f] && <span className="text-xs text-slate-500">({t(lang, `flagsrc.${p.flagSources[f]}` as DictKey)})</span>}
                    </li>
                  ))}
                  {selected.pin[5].length === 0 && selected.pin[3] === "IO" && <li>✓ {t(lang, "flag.safe")}</li>}
                </ul>
              </>
            ) : (
              <p className="text-sm text-slate-600">{t(lang, "pin.selected")}: –</p>
            )}
          </div>
          <div className="card max-h-[32rem] overflow-auto">
            <table className="tbl">
              <thead className="sticky top-0">
                <tr>
                  <th scope="col">{t(lang, "pin.header")}</th>
                  <th scope="col">{t(lang, "pin.no")}</th>
                  <th scope="col">{t(lang, "pin.label")}</th>
                  <th scope="col">{t(lang, "pin.gpio")}</th>
                  <th scope="col">{t(lang, "pin.functions")}</th>
                  <th scope="col">{t(lang, "pin.notes")}</th>
                </tr>
              </thead>
              <tbody ref={tableRef}>
                {rows.map((r) => {
                  const key = pinKey(r.header, r.pin[0]);
                  const isSel = key === sel;
                  return (
                    <tr
                      key={key}
                      data-pin={key}
                      className={`cursor-pointer ${isSel ? "bg-gold-100" : "hover:bg-teal-50"} ${matchesFilter(r.pin) ? "" : "opacity-40"}`}
                      onClick={() => set("pin", isSel ? null : key)}
                      aria-selected={isSel}
                    >
                      <td>{r.header}</td>
                      <td className="tabular-nums">{r.pin[0]}</td>
                      <td className="font-mono">
                        <button type="button" className="underline-offset-2 hover:underline" onClick={(e) => { e.stopPropagation(); set("pin", isSel ? null : key); }}>
                          {r.pin[1]}
                        </button>
                      </td>
                      <td className="font-mono">{r.pin[2] ?? "–"}</td>
                      <td className="text-xs">{r.pin[4]}</td>
                      <td className="text-xs">{r.pin[5].map((f) => (warnFlag([f]) ? "⚠ " : "") + flagLabel(lang, f)).join("; ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            <a href={p.source} target="_blank" rel="noopener noreferrer">
              {p.source.replace(/^https?:\/\//, "").slice(0, 70)}
            </a>{" "}
            · {p.checked}
            {p.note && <> · {l(lang, p.note)}</>}
          </p>
        </div>
      </div>
    </div>
  );
}
