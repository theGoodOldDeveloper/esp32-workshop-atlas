import { SZ } from "@/lib/szovegek";
import { DROT, type FotoAdat, type Rajz } from "@/lib/tipusok";
import type { Nyelv } from "@/lib/ut";
import type { Megjegyzes } from "@/lib/megjegyzes";
import { Foto, FotoForras } from "./Foto";

/** Bal oldalt a modul lábai sorrendben, jobb oldalt a panel lábai, köztük a drótok. */
export function Drotrajz({ ny, rajz, modulNev, panelNev, modulFoto, panelFoto }: { ny: Nyelv; rajz: Rajz; modulNev: string; panelNev: string; modulFoto?: FotoAdat | null; panelFoto?: FotoAdat | null }) {
  const sz = SZ[ny];
  const vanHely = rajz.sorok.some((s) => s.cel?.hely);
  return (
    <div className="szonyeg p-3 sm:p-6">
      <div className="dr dr-fej">
        <p className="self-end font-semibold leading-tight">{modulNev}</p><span /><p className="self-end font-semibold leading-tight">{panelNev}</p>
        {modulFoto ? <Foto ny={ny} foto={modulFoto} forras={false} sizes="(min-width: 36rem) 240px, 30vw" elso /> : <span />}<span />{panelFoto ? <Foto ny={ny} foto={panelFoto} forras={false} sizes="(min-width: 36rem) 240px, 38vw" elso /> : <span />}
        {modulFoto ? <FotoForras ny={ny} foto={modulFoto} rovid /> : <span />}<span />{panelFoto ? <FotoForras ny={ny} foto={panelFoto} rovid /> : <span />}
      </div>
      <ul className="dr" aria-label={sz.rajzCimke(modulNev, panelNev)}>
        {rajz.sorok.map((s) => (
          <li key={s.modul} className="dr-sor">
            <div className="dr-m"><span className="min-w-0 [overflow-wrap:anywhere]">{s.modul}</span><span className="dr-pad" /></div>
            <div className={`dr-k ${s.cel ? "" : s.ures ? "ures" : "fel"}`} style={{ "--drot": s.szerep ? DROT[s.szerep] : DROT.adc } as React.CSSProperties}>
              {s.cel ? <span className="sr-only"> → </span> : <span className="dr-szabadon">{s.szabadon}</span>}
              {s.kozbe && <span className="dr-kozbe">{s.kozbe}</span>}
            </div>
            <div className="dr-p">
              {s.cel && <>
                <span className="dr-pad" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><b className="font-semibold">{s.cel.nev}</b>{s.cel.allapot && s.cel.allapot !== "szabad" && <span className={`lab lab-${s.cel.allapot}`}>{sz.allapot[s.cel.allapot]}</span>}</span>
                  <span className="dr-hely block">{[s.cel.alatta, s.cel.hely].filter(Boolean).join(" · ")}</span>
                </span>
                {s.szerep && sz.szerep[s.szerep] && <span className="dr-hely hidden shrink-0 lg:block">{sz.szerep[s.szerep]}</span>}
              </>}
            </div>
          </li>
        ))}
      </ul>
      {vanHely && <p className="mt-2 text-sm text-halk">{sz.szamold(rajz.usb)}</p>}
    </div>
  );
}

const felsorol = (l: string[], es: string) => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ${es} ${l.at(-1)}`;

export function Figyelmeztetesek({ ny, lista, kell }: { ny: Nyelv; lista: Megjegyzes[]; kell: string | null }) {
  const sz = SZ[ny];
  if (!lista.length && !kell) return null;
  return (
    <div className="grid gap-3">
      {kell && <div className="rounded-lg border-l-4 border-[var(--feltetellel)] bg-[var(--feltetellel-h)] px-4 py-3"><h2 className="text-xl font-semibold text-[var(--feltetellel)]">{sz.kellHozza}</h2><p>{kell}</p></div>}
      {lista.length > 0 && <div className="rounded-lg border-l-4 border-[var(--feltetellel)] bg-[var(--feltetellel-h)] px-4 py-3">
        <h2 className="text-xl font-semibold text-[var(--feltetellel)]">{sz.erreFigyelj}</h2>
        <ul className="grid gap-1">{lista.map((f) => <li key={f.labak + f.szoveg}>{f.labak.length > 0 && <b className="font-semibold">{felsorol(f.labak, sz.es)}: </b>}{f.szoveg}</li>)}</ul>
      </div>}
    </div>
  );
}

export const Halozati = ({ ny }: { ny: Nyelv }) => (
  <div role="note" className="rounded-lg border-2 border-[var(--kerulendo)] bg-[var(--kerulendo-h)] px-4 py-3 text-[var(--kerulendo)]">
    <p className="flex items-center gap-2 font-cim text-2xl font-semibold leading-tight"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M13.5 1 4 14h6.5L9 23l10-13.5h-6.8z" /></svg>{SZ[ny].v230}</p>
    <p className="text-tinta">{SZ[ny].v230Szoveg}</p>
  </div>
);
