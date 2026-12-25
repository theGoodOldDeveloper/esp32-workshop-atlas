// Az eszközoldalak közös részei, mindig ugyanabban a sorrendben.
import { espboardsRajzok, foAdatok, fotoAdat, fotok, halozati, nevReszek, peldaYaml } from "@/lib/adat";
import type { Erzekelo, Kep, Kijelzo, Lab, Panel, PanelLabak } from "@/lib/sema";
import { ALLAPOT, TIPUS } from "@/lib/tipusok";
import { yamlDarabok } from "@/lib/yaml-csere";
import { Halozati } from "./Drotrajz";
import { Foto } from "./Foto";
import { Hiv } from "./Hiv";
import { Kod } from "./Kod";
import { Labkiosztas } from "./Labkiosztas";
import { ModulKep } from "./ModulKep";

type Eszkoz = Panel | Kijelzo | Erzekelo;

export const Szakasz = ({ cim, id, children, bevezeto }: { cim: string; id?: string; children: React.ReactNode; bevezeto?: string }) => (
  <section id={id} className="mt-12"><h2 className="mb-4 text-xl font-semibold sm:text-2xl">{cim}</h2>{bevezeto && <p className="-mt-2 mb-4 max-w-prose text-halk">{bevezeto}</p>}{children}</section>
);

export const Lista = ({ elemek, ket }: { elemek: string[]; ket?: boolean }) => <ul className={`lista ${ket ? "gap-x-10 sm:grid-cols-2" : "max-w-prose"}`}>{elemek.map((x) => <li key={x}>{x}</li>)}</ul>;

export function Fej({ e, vissza }: { e: Eszkoz; vissza: { u: string; n: string } }) {
  const foto = fotoAdat(fotok(e)[0]), [nev, mellek] = nevReszek(e.nev);
  const adatok = [...(e.meret ? [{ nev: "Méret", ertek: `${e.meret} (${e.meret_forras})` }] : []), ...foAdatok(e)];
  return (
    <>
      <p className="pt-4 text-[0.95rem]"><Hiv href={vissza.u} className="link">{vissza.n}</Hiv></p>
      <div className="mt-3 grid items-start gap-x-10 gap-y-5 md:grid-cols-[7fr_6fr] md:grid-rows-[auto_1fr]">
        {foto ? <Foto foto={foto} elso sizes="(min-width: 48rem) 600px, 92vw" className="md:row-span-2" /> : <ModulKep e={e} className="md:row-span-2" />}
        <div className="max-md:order-first">
          <h1 className="text-3xl font-bold sm:text-4xl">{nev}{mellek && <span className="mt-1 block text-2xl font-medium text-halk"> {mellek}</span>}</h1>
          <p className="mt-3 text-xl leading-snug">{e.alcim}</p>
        </div>
        <div className="grid gap-5">
          <dl>{adatok.map((a) => <div key={a.nev} className="grid grid-cols-[8rem_1fr] gap-3 border-t border-vonal py-2.5"><dt className="text-halk">{a.nev}</dt><dd className="font-semibold">{a.ertek}</dd></div>)}</dl>
          {halozati(e) && <Halozati />}
        </div>
      </div>
    </>
  );
}

const LabTabla = ({ cim, labak }: { cim: string; labak: Lab[] }) => (
  <div className="overflow-x-auto"><table className="tabla text-[0.95rem]">
    <caption className="pb-2 pt-4 text-left font-cim text-xl font-semibold">{cim}</caption>
    <thead><tr><th scope="col">Láb</th><th scope="col">Állapot</th><th scope="col">Funkciók</th><th scope="col">Megjegyzés</th></tr></thead>
    <tbody>{labak.map((l, i) => {
      const nev = typeof l.gpio === "number" ? `GPIO${l.gpio}` : l.gpio ?? l.felirat;
      return <tr key={i}><td className="whitespace-nowrap font-semibold">{nev}{l.felirat !== nev && ` (${l.felirat})`}</td><td><span className={`lab lab-${l.allapot ?? l.tipus}`}>{l.allapot ? ALLAPOT[l.allapot] : TIPUS[l.tipus as keyof typeof TIPUS]}</span></td><td>{l.funkciok.join(", ")}</td><td>{l.megjegyzes}</td></tr>;
    })}</tbody>
  </table></div>
);

const Espboards = ({ kep }: { kep: Kep }) => (
  <figure className="py-2">
    <a href={`/${kep.fajl}`} className="block overflow-hidden rounded-lg border border-vonal bg-white">
      {/* Változatlan fájl, a rajz alján a forrásjelöléssel. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/${kep.fajl}`} alt={kep.felirat} loading="lazy" className="h-auto w-full" />
    </a>
    <figcaption className="forras">{kep.felirat}. Lábkiosztás: <a href={kep.forras_url} rel="noopener">ESPBoards</a>, <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.hu" rel="noopener license">CC BY-NC 4.0</a>. Kattints rá a teljes mérethez.</figcaption>
  </figure>
);

export const LabkiosztasSzakasz = ({ e }: { e: Labas }) => <Szakasz cim="Lábkiosztás" id="labkiosztas"><LabkiosztasBelso e={e} /></Szakasz>;

type Labas = { nev: string; labak: PanelLabak; ajanlott_labak: Panel["ajanlott_labak"]; kepek: Kep[] };
export function LabkiosztasBelso({ e }: { e: Labas }) {
  const l = e.labak;
  const rovid = e.nev.replace(/ \(.*\)$/, "");
  const vanLab = l.bal.length + l.jobb.length + l.csatlakozok.length > 0;
  const rajzok = espboardsRajzok(e);
  return (
    <>
      {vanLab && <Labkiosztas adat={{ nev: rovid, usb: l.usb_helye, bal: l.bal, jobb: l.jobb, balCim: l.bal_cim, jobbCim: l.jobb_cim, csatlakozok: l.csatlakozok, ajanlott: e.ajanlott_labak }} />}
      <div className="mt-6">
        {rajzok.length > 0 && <details className="nyit"><summary>Részletes rajz (ESPBoards, angol)</summary><div className="pb-4">{rajzok.map((k) => <Espboards key={k.fajl} kep={k} />)}</div></details>}
        {vanLab && <details className="nyit"><summary>Minden láb táblázatban</summary><div className="grid gap-x-10 pb-4 lg:grid-cols-2">
          {l.bal.length > 0 && <LabTabla cim={l.bal_cim ? `Bal oldal, ${l.bal_cim}` : "Bal oldal"} labak={l.bal} />}
          {l.jobb.length > 0 && <LabTabla cim={l.jobb_cim ? `Jobb oldal, ${l.jobb_cim}` : "Jobb oldal"} labak={l.jobb} />}
          {l.csatlakozok.map((c) => <LabTabla key={c.nev} cim={c.nev} labak={c.labak} />)}
        </div></details>}
        {l.belso_bekotes && <details className="nyit"><summary>Belső bekötés: ezek a lábak foglaltak</summary><table className="tabla mb-4"><tbody>{l.belso_bekotes.map((b) => <tr key={b.mi}><th scope="row" className="w-1/3">{b.mi}</th><td>{b.labak}</td></tr>)}</tbody></table></details>}
      </div>
      {l.valtozatok.map((v) => {
        const foto = fotoAdat(fotok(e).find((k) => k.felirat === v.nev));
        return (
          <div key={v.nev} className="mt-8 border-t border-vonal pt-6">
            <div className="grid items-start gap-5 sm:grid-cols-[13rem_1fr]">
              {foto && <Foto foto={foto} sizes="(min-width: 36rem) 210px, 92vw" rovid />}
              <div><h3 className="text-2xl font-semibold">Változat: {v.nev}</h3><p className="mt-1 max-w-prose">{v.megj}</p><p className="mt-1 text-halk">Méret: {v.meret}</p></div>
            </div>
            {v.bal && v.jobb && <details className="nyit mt-4"><summary>{v.nev} lábkiosztása</summary><div className="pb-5"><Labkiosztas adat={{ nev: v.nev.length > 26 ? rovid : v.nev, usb: v.usb_helye ?? null, bal: v.bal, jobb: v.jobb, csatlakozok: [], ajanlott: {} }} /></div></details>}
          </div>
        );
      })}
    </>
  );
}

export const Parameterek = ({ e }: { e: Eszkoz }) => <details className="nyit"><summary>Paraméterek</summary><table className="tabla mb-4"><tbody>{e.parameterek.filter((p) => p.ertek !== "–").map((p) => <tr key={p.nev}><th scope="row" className="w-2/5 sm:w-1/3">{p.nev}</th><td>{p.ertek}</td></tr>)}</tbody></table></details>;
export const Forrasok = ({ e }: { e: Eszkoz }) => <details className="nyit"><summary>Források</summary><ul className="grid gap-1.5 pb-5">{e.forrasok.map((f) => <li key={f} className="[overflow-wrap:anywhere]"><a className="link" href={f} rel="noopener">{f.replace(/^https?:\/\//, "")}</a></li>)}</ul></details>;

export function Vege({ e }: { e: Eszkoz }) {
  const yaml = peldaYaml(e);
  return (
    <>
      <div className="grid gap-x-12 md:grid-cols-2">
        {e.hogyan.length + e.tippek.length > 0 && <Szakasz cim="Hogyan használd"><Lista elemek={[...e.hogyan, ...e.tippek]} /></Szakasz>}
        {e.figyelj.length > 0 && <Szakasz cim="Mire vigyázz"><Lista elemek={e.figyelj} /></Szakasz>}
      </div>
      <section className="mt-12" aria-label="Részletek">
        <Parameterek e={e} />
        {yaml && <details className="nyit"><summary>ESPHome-példa</summary><div className="pb-5"><Kod darabok={yamlDarabok(yaml)} /><p className="forras">{!Array.isArray(e.labak) ? "" : "A lábszámok az ESP32 DevKithez tartoznak. "}{e.yaml?.ellenorizve && `Ellenőrizve: ${e.yaml.ellenorizve}. `}Valódi hardveren nem próbáltuk.</p></div></details>}
        <Forrasok e={e} />
      </section>
    </>
  );
}
