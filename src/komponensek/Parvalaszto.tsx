"use client";
import { useState } from "react";
import { DROT, type FotoAdat } from "@/lib/tipusok";
import { SZ } from "@/lib/szovegek";
import { ut, type Nyelv } from "@/lib/ut";
import type { ModulLab } from "@/lib/sema";
import { Foto } from "./Foto";
import { Hiv } from "./Hiv";

type Tetel = { id: string; nev: string; foto: FotoAdat | null };
export type ParvalasztoAdat = {
  panelek: { cim: string; lista: Tetel[] }[];
  erzekelok: { cim: string; lista: (Tetel & { szerepek: NonNullable<ModulLab["szerep"]>[]; nem: string[] })[] }[];
};

/** „Mit kötsz mihez?”: a két fotó között annyi és olyan színű drót fut, amennyi a modulhoz kell. */
export function Parvalaszto({ ny, adat, panel, erzekelo, kepes = true }: { ny: Nyelv; adat: ParvalasztoAdat; panel: string; erzekelo: string; kepes?: boolean }) {
  const sz = SZ[ny];
  const [p, setP] = useState(panel), [e, setE] = useState(erzekelo);
  const pt = adat.panelek.flatMap((c) => c.lista).find((x) => x.id === p)!;
  const et = adat.erzekelok.flatMap((c) => c.lista).find((x) => x.id === e)!;
  const nem = et.nem.includes(p);
  const n = et.szerepek.length;
  const lista = (cs: { cim: string; lista: Tetel[] }[]) => cs.map((c) => <optgroup key={c.cim} label={c.cim}>{c.lista.map((t) => <option key={t.id} value={t.id}>{t.nev}</option>)}</optgroup>);

  return (
    <div className={kepes ? "szonyeg p-3 sm:p-6" : ""}>
      {kepes && (
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_minmax(6rem,.7fr)_minmax(0,1fr)]">
          {et.foto ? <Foto ny={ny} foto={et.foto} rovid elso sizes="(min-width: 64rem) 380px, 42vw" /> : <div className="keret grid place-items-center bg-lap p-3 text-center font-semibold">{et.nev}</div>}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={`aspect-auto h-full max-h-64 w-full self-start ${nem ? "opacity-25" : ""}`}>
            {et.szerepek.map((s, i) => {
              const a = 50 + (i - (n - 1) / 2) * Math.min(13, 70 / n), b = 50 + (i - (n - 1) / 2) * Math.min(9, 52 / n);
              return <path key={i} d={`M0 ${a} C45 ${a} 55 ${b} 100 ${b}`} fill="none" strokeWidth="5" vectorEffect="non-scaling-stroke" style={{ stroke: DROT[s] }} />;
            })}
          </svg>
          {pt.foto && <Foto ny={ny} foto={pt.foto} rovid elso sizes="(min-width: 64rem) 380px, 42vw" />}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block"><span className="mb-1 block font-semibold">{sz.erzekelo}</span><select className="valaszto" value={e} onChange={(x) => setE(x.target.value)}>{lista(adat.erzekelok)}</select></label>
        <label className="block"><span className="mb-1 block font-semibold">{sz.panel}</span><select className="valaszto" value={p} onChange={(x) => setP(x.target.value)}>{lista(adat.panelek)}</select></label>
        <Hiv ny={ny} href={`/bekotes/${p}/${e}`} className="gomb">{sz.mutasd}</Hiv>
      </div>
      <p aria-live="polite" className={nem ? "mt-3 font-semibold" : "sr-only"}>{nem ? sz.parosNem : ""}</p>
      <noscript><p className="mt-3">{sz.jsNelkul[0]}<a className="link" href={ut(ny, "/erzekelok")}>{sz.jsNelkul[1]}</a>{sz.jsNelkul[2]}</p></noscript>
    </div>
  );
}
