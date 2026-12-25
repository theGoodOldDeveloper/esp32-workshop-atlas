"use client";
import { useEffect, useRef, useState } from "react";
import type { Gpio, Lab } from "@/lib/sema";
import { ALLAPOT, TIPUS } from "@/lib/tipusok";

export type LabkiosztasAdat = {
  nev: string; usb: "fent" | "lent" | null;
  bal: Lab[]; jobb: Lab[]; balCim?: string; jobbCim?: string;
  csatlakozok: { nev: string; labak: Lab[] }[];
  ajanlott: Record<string, Gpio>;
};
const gpioNev = (g: Gpio) => (typeof g === "number" ? `GPIO${g}` : g);
const labNev = (l: Lab) => (l.gpio === null ? l.felirat : gpioNev(l.gpio));
const fajta = (l: Lab) => l.allapot ?? (l.tipus as keyof typeof TIPUS);
const szo = (l: Lab) => (l.allapot ? ALLAPOT[l.allapot] : l.tipus === "tap" ? l.megjegyzes : TIPUS[l.tipus as keyof typeof TIPUS]);
const JELEK = [["szabad", "szabad"], ["feltetellel", "feltétellel"], ["kerulendo", "ne használd"], ["tap", "táp"], ["fold", "föld"], ["vezerlo", "vezérlő"]] as const;

export function Labkiosztas({ adat }: { adat: LabkiosztasAdat }) {
  const oszlopok = [adat.bal, adat.jobb, ...adat.csatlakozok.map((c) => c.labak)];
  const [valasztott, setValasztott] = useState<[number, number] | null>(null);
  const [raallt, setRaallt] = useState<[number, number] | null>(null);
  const [tab, setTab] = useState<[number, number]>(() => [oszlopok.findIndex((o) => o.length > 0), 0]);
  const gombok = useRef(new Map<string, HTMLButtonElement>());
  const doboz = useRef<HTMLDivElement>(null);
  // Telefonon a leírás a képernyő alján jelenik meg: ha épp a választott lábat takarná, odébb görget.
  useEffect(() => {
    if (!valasztott || !doboz.current || !matchMedia("(max-width: 63.99rem)").matches) return;
    const g = gombok.current.get(valasztott.join("-"))!.getBoundingClientRect(), d = doboz.current.getBoundingClientRect();
    if (g.bottom > d.top - 8 && g.top < d.bottom) scrollBy({ top: g.bottom - d.top + 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [valasztott]);
  const hely = raallt ?? valasztott;
  const lab = hely && oszlopok[hely[0]]![hely[1]];

  const ugrik = (o: number, s: number) => {
    const oszlop = oszlopok[o];
    if (!oszlop?.length) return;
    gombok.current.get(`${o}-${Math.min(Math.max(s, 0), oszlop.length - 1)}`)?.focus();
  };
  const billentyu = (e: React.KeyboardEvent, o: number, s: number) => {
    const uj = { ArrowDown: [o, s + 1], ArrowUp: [o, s - 1], ArrowLeft: [o - 1, s], ArrowRight: [o + 1, s], Home: [o, 0], End: [o, 999] }[e.key];
    if (uj) { e.preventDefault(); ugrik(uj[0]!, uj[1]!); }
  };

  const sor = (l: Lab, o: number, s: number) => {
    const nev = labNev(l), silk = l.felirat !== nev ? l.felirat : "";
    const kiv = valasztott?.[0] === o && valasztott[1] === s;
    return (
      <li key={s}>
        <button
          type="button" className="lk-gomb" aria-pressed={kiv} tabIndex={tab[0] === o && tab[1] === s ? 0 : -1}
          ref={(b) => { if (b) gombok.current.set(`${o}-${s}`, b); else gombok.current.delete(`${o}-${s}`); }}
          onClick={() => setValasztott([o, s])} onKeyDown={(e) => billentyu(e, o, s)}
          onFocus={() => { setTab([o, s]); setValasztott([o, s]); }}
          onPointerEnter={(e) => e.pointerType === "mouse" && setRaallt([o, s])} onPointerLeave={() => setRaallt(null)}
        >
          {o < 2 ? <span className="lk-silk"><span className="lk-pad" /><span>{silk}</span></span> : <span className="lk-pad" />}
          <span className={`lab lab-${fajta(l)}`}>{nev}</span>
          <span className="lk-allapot">{szo(l)}</span>
          <span className="lk-funkcio">{[o >= 2 && silk, ...l.funkciok].filter(Boolean).join(" · ")}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="lk grid gap-4 lg:grid-cols-[1fr_17rem]">
      <p className="csak-kepernyo -mb-1 font-sans text-halk lg:hidden">Koppints egy lábra, és kiírja, mire használható.</p>
      <div className="szonyeg min-w-0 px-2 py-4 sm:p-6">
        <ul className="mb-5 flex flex-wrap gap-1.5 text-sm" aria-label="Jelmagyarázat">{JELEK.map(([k, n]) => <li key={k} className={`lab lab-${k}`}>{n}</li>)}</ul>
        {(adat.bal.length > 0 || adat.jobb.length > 0) && <>
          {(adat.balCim || adat.jobbCim) && <div className="mb-3 flex justify-between text-sm text-halk"><span>{adat.balCim}</span><span>{adat.jobbCim ?? adat.balCim}</span></div>}
          <div className={`lk-panel ${adat.usb === "fent" ? "mt-3" : ""} ${adat.usb === "lent" ? "mb-3" : ""}`}>
            <div className="lk-lap" aria-hidden="true">
              <span className="lk-nev">{adat.nev}</span>
              {adat.usb && <span className={`lk-usb ${adat.usb === "fent" ? "-top-2" : "-bottom-2"}`}>USB</span>}
            </div>
            <ul className="lk-bal min-w-0" aria-label="Bal oldal">{adat.bal.map((l, i) => sor(l, 0, i))}</ul>
            <ul className="lk-jobb min-w-0" aria-label="Jobb oldal">{adat.jobb.map((l, i) => sor(l, 1, i))}</ul>
          </div>
        </>}
        {adat.csatlakozok.length > 0 && <div className="mt-6 grid gap-x-8 gap-y-6 first:mt-0 sm:grid-cols-2">
          {adat.csatlakozok.map((c, i) => <div key={c.nev} className="lk-csatl"><h3 className="mb-1.5 text-lg font-semibold">{c.nev}</h3><ul className="pl-0">{c.labak.map((l, j) => sor(l, i + 2, j))}</ul></div>)}
        </div>}
      </div>
      <div ref={doboz} className={`csak-kepernyo self-start rounded-xl border border-vonal bg-lap px-4 py-3 font-sans lg:sticky lg:top-4 lg:bottom-auto lg:min-h-52 lg:shadow-none ${lab ? "sticky bottom-2 z-10 shadow-lg" : "max-lg:hidden"}`} aria-live="polite">
        {lab ? <>
          <p className="flex flex-wrap items-center gap-2"><b className="font-cim text-2xl font-semibold leading-none">{labNev(lab)}</b><span className={`lab lab-${fajta(lab)} text-sm`}>{lab.allapot ? ALLAPOT[lab.allapot] : TIPUS[lab.tipus as keyof typeof TIPUS]}</span></p>
          <dl className="mt-2 text-[0.98rem] leading-snug">
            {lab.felirat !== labNev(lab) && <div><dt className="inline text-halk">Felirat a panelen: </dt><dd className="inline">{lab.felirat}</dd></div>}
            {lab.funkciok.length > 0 && <div><dt className="inline text-halk">Tudja: </dt><dd className="inline">{lab.funkciok.join(", ")}</dd></div>}
            {lab.gpio !== null && Object.entries(adat.ajanlott).some(([, g]) => g === lab.gpio) && <div><dt className="inline text-halk">Ajánlott erre: </dt><dd className="inline">{Object.entries(adat.ajanlott).filter(([, g]) => g === lab.gpio).map(([n]) => n).join(", ")}</dd></div>}
            {lab.megjegyzes && <div><dt className="inline text-halk">Megjegyzés: </dt><dd className="inline">{lab.megjegyzes}</dd></div>}
          </dl>
        </> : <p className="text-halk">Kattints egy lábra, és itt látod, mire használható. Billentyűzettel a nyilakkal lépkedhetsz.</p>}
      </div>
    </div>
  );
}
