import { ALLAPOT, DROT, SZEREP, type FotoAdat, type Rajz } from "@/lib/tipusok";
import type { Megjegyzes } from "@/lib/megjegyzes";
import { Foto, FotoForras } from "./Foto";

/** Bal oldalt a modul lábai sorrendben, jobb oldalt a panel lábai, köztük a drótok. */
export function Drotrajz({ rajz, modulNev, panelNev, modulFoto, panelFoto }: { rajz: Rajz; modulNev: string; panelNev: string; modulFoto?: FotoAdat | null; panelFoto?: FotoAdat | null }) {
  const vanHely = rajz.sorok.some((s) => s.cel?.hely);
  return (
    <div className="szonyeg p-3 sm:p-6">
      <div className="dr dr-fej">
        <p className="self-end font-semibold leading-tight">{modulNev}</p><span /><p className="self-end font-semibold leading-tight">{panelNev}</p>
        {modulFoto ? <Foto foto={modulFoto} forras={false} sizes="(min-width: 36rem) 240px, 30vw" elso /> : <span />}<span />{panelFoto ? <Foto foto={panelFoto} forras={false} sizes="(min-width: 36rem) 240px, 38vw" elso /> : <span />}
        {modulFoto ? <FotoForras foto={modulFoto} rovid /> : <span />}<span />{panelFoto ? <FotoForras foto={panelFoto} rovid /> : <span />}
      </div>
      <ul className="dr" aria-label={`${modulNev} bekötése, ${panelNev}`}>
        {rajz.sorok.map((s) => (
          <li key={s.modul} className="dr-sor">
            <div className="dr-m"><span className="min-w-0 [overflow-wrap:anywhere]">{s.modul}</span><span className="dr-pad" /></div>
            <div className={`dr-k ${s.cel ? "" : s.szabadon === "szabadon marad" ? "ures" : "fel"}`} style={{ "--drot": s.szerep ? DROT[s.szerep] : DROT.adc } as React.CSSProperties}>
              {s.cel ? <span className="sr-only"> → </span> : <span className="dr-szabadon">{s.szabadon}</span>}
              {s.kozbe && <span className="dr-kozbe">{s.kozbe}</span>}
            </div>
            <div className="dr-p">
              {s.cel && <>
                <span className="dr-pad" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><b className="font-semibold">{s.cel.nev}</b>{s.cel.allapot && s.cel.allapot !== "szabad" && <span className={`lab lab-${s.cel.allapot}`}>{ALLAPOT[s.cel.allapot]}</span>}</span>
                  <span className="dr-hely block">{[s.cel.alatta, s.cel.hely].filter(Boolean).join(" · ")}</span>
                </span>
                {s.szerep && SZEREP[s.szerep] && <span className="dr-hely hidden shrink-0 lg:block">{SZEREP[s.szerep]}</span>}
              </>}
            </div>
          </li>
        ))}
      </ul>
      {vanHely && <p className="mt-2 text-sm text-halk">A lábakat fentről számold{rajz.usb && `, úgy, hogy az USB ${rajz.usb} van`}.</p>}
    </div>
  );
}

const felsorol = (l: string[]) => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} és ${l.at(-1)}`;

export function Figyelmeztetesek({ lista, kell }: { lista: Megjegyzes[]; kell: string | null }) {
  if (!lista.length && !kell) return null;
  return (
    <div className="grid gap-3">
      {kell && <div className="rounded-lg border-l-4 border-[var(--feltetellel)] bg-[var(--feltetellel-h)] px-4 py-3"><h2 className="text-xl font-semibold text-[var(--feltetellel)]">Kell hozzá</h2><p>{kell}</p></div>}
      {lista.length > 0 && <div className="rounded-lg border-l-4 border-[var(--feltetellel)] bg-[var(--feltetellel-h)] px-4 py-3">
        <h2 className="text-xl font-semibold text-[var(--feltetellel)]">Erre figyelj</h2>
        <ul className="grid gap-1">{lista.map((f) => <li key={f.labak + f.szoveg}>{f.labak.length > 0 && <b className="font-semibold">{felsorol(f.labak)}: </b>}{f.szoveg}</li>)}</ul>
      </div>}
    </div>
  );
}

export const Halozati = () => (
  <div role="note" className="rounded-lg border-2 border-[var(--kerulendo)] bg-[var(--kerulendo-h)] px-4 py-3 text-[var(--kerulendo)]">
    <p className="flex items-center gap-2 font-cim text-2xl font-semibold leading-tight"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M13.5 1 4 14h6.5L9 23l10-13.5h-6.8z" /></svg>230 V: életveszély</p>
    <p className="text-tinta">A hálózati feszültségű oldalt villanyszerelő kösse be. Munka előtt kapcsold le a kismegszakítót.</p>
  </div>
);
