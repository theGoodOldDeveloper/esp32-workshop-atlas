"use client";
/**
 * Measurement sheet + gap calculator. The pocket is outer size + 2 × gap per side, for a TEST PIECE only.
 * Nothing here is derived from the diagonal. State is in the URL (?from=…&w=…&h=…&gap=…).
 */
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { DisplayLite, Lang } from "@/lib/types";
import { fmtNum } from "@/lib/i18n";
import { pocket } from "@/lib/hw";
import { useCatalog } from "./useCatalog";

const DEFAULT = { w: 192.96, h: 110.76, gap: 0.3, from: "waveshare-esp32-s3-touch-lcd-7" };
const TRIALS = [0.2, 0.3, 0.4];

export function MountingTool({ lang }: { lang: Lang }) {
  const H = lang === "hu";
  const { cat } = useCatalog();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const num = (k: string, d: number) => {
    const v = parseFloat((params?.get(k) ?? "").replace(",", "."));
    return Number.isFinite(v) && v > 0 ? v : d;
  };
  const from = params?.get("from") ?? (params?.get("w") ? "" : DEFAULT.from);
  const w = num("w", DEFAULT.w);
  const h = num("h", DEFAULT.h);
  const gap = Math.min(num("gap", DEFAULT.gap), 5);
  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(params?.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "") p.delete(k);
      else p.set(k, v);
    }
    router.replace(`${pathname}?${p.toString()}#gap`, { scroll: false });
    setTimeout(() => window.dispatchEvent(new Event("atlas:urlchange")), 0);
  };
  const measured = useMemo(() => (cat ? cat.displays.filter((d) => d.mech?.bodyMm || d.outlineMm).sort((a, b) => (a.code ?? "~").localeCompare(b.code ?? "~") || a.name.localeCompare(b.name)) : []), [cat]);
  const d: DisplayLite | undefined = cat?.displays.find((x) => x.id === from);
  const [pw, ph] = pocket([w, h], gap);
  const f = (v: number) => fmtNum(lang, v);

  const pick = (id: string) => {
    const x = cat?.displays.find((y) => y.id === id);
    const o = x?.mech?.bodyMm ?? x?.outlineMm;
    set({ from: id || null, w: o?.[0] ? String(o[0]) : null, h: o?.[1] ? String(o[1]) : null });
  };

  const sheet: [string, string | null][] = d
    ? [
        [H ? "Test X × Y × Z" : "Body X × Y × Z", (d.mech?.bodyMm ?? d.outlineMm)?.map((v) => (v == null ? "?" : f(v))).join(" × ") ?? null],
        [H ? "Aktív képterület" : "Active area", d.mech?.activeMm?.map((v) => (v == null ? "?" : f(v))).join(" × ") ?? null],
        [H ? "Üveg" : "Glass", d.mech?.glassMm?.map((v) => (v == null ? "?" : f(v))).join(" × ") ?? null],
        [H ? "Üveg eltolása a testhez képest" : "Glass offset from the body", null],
        [H ? "Kivágás (gyártói)" : "Cut-out (manufacturer)", null],
        [H ? "Furatok (X; Y; ⌀)" : "Holes (X; Y; ⌀)", d.mech?.holes.length ? d.mech.holes.map((x) => `${f(x.x)}; ${f(x.y)}; ⌀${f(x.d)}`).join(" · ") : null],
        [H ? "Csatlakozók iránya" : "Connector direction", null],
        [H ? "Dugóhely és kábelhajlítás" : "Plug space and cable bend", null],
        [H ? "Antenna szabad tere" : "Antenna clearance", null],
        [H ? "Hő és szellőzés" : "Heat and ventilation", null],
        [H ? "Szabad GPIO" : "Free GPIO", null],
        [H ? "EU-szerelvénydoboz" : "EU wall box", H ? "nincs igazolva" : "not verified"],
        [H ? "Süllyesztett / falon kívüli" : "Flush / surface", null],
        [H ? "Rajz" : "Drawing", d.mech?.drawing ?? d.links.cad ?? null],
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-4" id="gap">
        <h2 className="font-semibold text-navy-900">{H ? "Réskalkulátor próbatesthez" : "Gap calculator for a test piece"}</h2>
        <label className="mt-3 block text-sm">
          {H ? "Kijelző (mért vagy közölt külmérettel)" : "Display (with a measured or published outline)"}
          <select className="input mt-1 w-full" value={from} onChange={(e) => pick(e.target.value)} data-testid="mount-pick">
            <option value="">{H ? "— saját méret —" : "— my own size —"}</option>
            {measured.map((x) => (
              <option key={x.id} value={x.id}>
                {x.code ? `${x.code} · ` : ""}
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
          {(
            [
              ["w", H ? "Külső szélesség (mm)" : "Outer width (mm)", w],
              ["h", H ? "Külső magasság (mm)" : "Outer height (mm)", h],
              ["gap", H ? "Rés oldalanként (mm)" : "Gap per side (mm)", gap],
            ] as const
          ).map(([k, label, v]) => (
            <label key={k}>
              {label}
              <input
                className="input mt-1 w-full tabular-nums"
                inputMode="decimal"
                defaultValue={String(v)}
                key={`${k}${v}`}
                data-testid={`mount-${k}`}
                onBlur={(e) => set({ [k]: e.target.value.replace(",", "."), ...(k !== "gap" ? { from: null } : {}) })}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              />
            </label>
          ))}
        </div>
        <p className="mt-4 text-lg font-semibold tabular-nums" data-testid="mount-pocket">
          {H ? "Fészek:" : "Pocket:"} {f(pw)} × {f(ph)} mm
        </p>
        <p className="text-sm text-slate-600">
          = {f(w)} + 2 × {f(gap)} · {f(h)} + 2 × {f(gap)}
        </p>
        <p className="mt-2 rounded-lg border-l-4 border-gold-500 bg-gold-100/50 p-2 text-sm" role="note">
          {H
            ? "Ez próbatest (illesztési minta) kiindulómérete, nem szerelési nyílás. Nyomtasd ki a sarkokat és egy portnyílást a végleges anyagból és tájolásban, és válaszd azt, amelyik előfeszítés nélkül illeszkedik."
            : "This is a starting size for a test piece (fit coupon), not a mounting opening. Print two corners and a port opening in the final material and orientation, and pick the fit without preload."}
        </p>
        <table className="tbl mt-3 text-sm">
          <thead>
            <tr>
              <th scope="col">{H ? "Próbarés / oldal" : "Trial gap / side"}</th>
              <th scope="col">{H ? "Fészek" : "Pocket"}</th>
            </tr>
          </thead>
          <tbody>
            {TRIALS.map((g) => {
              const [a, b] = pocket([w, h], g);
              return (
                <tr key={g}>
                  <td className="tabular-nums">{f(g)} mm</td>
                  <td className="tabular-nums">
                    {f(a)} × {f(b)} mm
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card p-4">
        <h2 className="font-semibold text-navy-900">{H ? "Mérési lap" : "Measurement sheet"}</h2>
        {!d ? (
          <p className="mt-2 text-sm text-slate-600">{H ? "Válassz kijelzőt a bal oldalon." : "Pick a display on the left."}</p>
        ) : (
          <>
            <p className="mt-1 text-sm">
              <a href={`/${lang}/displays/${d.id}`}>{d.name}</a>
            </p>
            <table className="tbl mt-2 text-sm" data-testid="mount-sheet">
              <tbody>
                {sheet.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>
                      {v ? (
                        /^https?:/.test(v) ? (
                          <a href={v} target="_blank" rel="noopener noreferrer">
                            {H ? "megnyitás" : "open"} ↗
                          </a>
                        ) : (
                          v
                        )
                      ) : (
                        <span className="text-warn-700">{H ? "mérd meg" : "measure"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-600">
              {H
                ? "A STEP/DXF/STL fájlok licencét mindig a forrásoldalon ellenőrizd. Az STL háló: a furatközepeket külön mérd."
                : "Always check the licence of STEP/DXF/STL files at their source. STL is a mesh: verify hole centres separately."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
