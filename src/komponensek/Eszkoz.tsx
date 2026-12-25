// Az eszközoldalak közös részei, mindig ugyanabban a sorrendben.
import { espboardsRajzok, foAdatok, fotoAdat, fotok, halozati, nevReszek, peldaYaml } from "@/lib/adat";
import type { Erzekelo, Kep, Kijelzo, Lab, Panel, PanelLabak } from "@/lib/sema";
import { SZ } from "@/lib/szovegek";
import type { Nyelv } from "@/lib/ut";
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

export function Fej({ ny, e, vissza }: { ny: Nyelv; e: Eszkoz; vissza: { u: string; n: string } }) {
  const foto = fotoAdat(fotok(e)[0]), [nev, mellek] = nevReszek(e.nev);
  const adatok = [...(e.meret ? [{ nev: SZ[ny].meret, ertek: `${e.meret} (${e.meret_forras})` }] : []), ...foAdatok(ny, e)];
  return (
    <>
      <p className="pt-4 text-[0.95rem]"><Hiv ny={ny} href={vissza.u} className="link">{vissza.n}</Hiv></p>
      <div className="mt-3 grid items-start gap-x-10 gap-y-5 md:grid-cols-[7fr_6fr] md:grid-rows-[auto_1fr]">
        {foto ? <Foto ny={ny} foto={foto} elso sizes="(min-width: 48rem) 600px, 92vw" className="md:row-span-2" /> : <ModulKep ny={ny} e={e} className="md:row-span-2" />}
        <div className="max-md:order-first">
          <h1 className="text-3xl font-bold sm:text-4xl">{nev}{mellek && <span className="mt-1 block text-2xl font-medium text-halk"> {mellek}</span>}</h1>
          <p className="mt-3 text-xl leading-snug">{e.alcim}</p>
        </div>
        <div className="grid gap-5">
          <dl>{adatok.map((a) => <div key={a.nev} className="grid grid-cols-[8rem_1fr] gap-3 border-t border-vonal py-2.5"><dt className="text-halk">{a.nev}</dt><dd className="font-semibold">{a.ertek}</dd></div>)}</dl>
          {halozati(e) && <Halozati ny={ny} />}
        </div>
      </div>
    </>
  );
}

const LabTabla = ({ ny, cim, labak }: { ny: Nyelv; cim: string; labak: Lab[] }) => (
  <div className="overflow-x-auto"><table className="tabla text-[0.95rem]">
    <caption className="pb-2 pt-4 text-left font-cim text-xl font-semibold">{cim}</caption>
    <thead><tr>{[SZ[ny].lab, SZ[ny].allapotFej, SZ[ny].funkciok, SZ[ny].megjegyzes].map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
    <tbody>{labak.map((l, i) => {
      const nev = typeof l.gpio === "number" ? `GPIO${l.gpio}` : l.gpio ?? l.felirat;
      return <tr key={i}><td className="whitespace-nowrap font-semibold">{nev}{l.felirat !== nev && ` (${l.felirat})`}</td><td><span className={`lab lab-${l.allapot ?? l.tipus}`}>{l.allapot ? SZ[ny].allapot[l.allapot] : SZ[ny].tipus[l.tipus as "tap"]}</span></td><td>{l.funkciok.join(", ")}</td><td>{l.megjegyzes}</td></tr>;
    })}</tbody>
  </table></div>
);

const Espboards = ({ ny, kep }: { ny: Nyelv; kep: Kep }) => (
  <figure className="py-2">
    <a href={`/${kep.fajl}`} className="block overflow-hidden rounded-lg border border-vonal bg-white">
      {/* Változatlan fájl, a rajz alján a forrásjelöléssel. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/${kep.fajl}`} alt={kep.felirat} loading="lazy" className="h-auto w-full" />
    </a>
    <figcaption className="forras">{kep.felirat}. {SZ[ny].labkiosztas}: <a href={kep.forras_url} rel="noopener">ESPBoards</a>, <a href={`https://creativecommons.org/licenses/by-nc/4.0/deed.${ny}`} rel="noopener license">CC BY-NC 4.0</a>. {SZ[ny].teljesMeret}</figcaption>
  </figure>
);

export const LabkiosztasSzakasz = ({ ny, e }: { ny: Nyelv; e: Labas }) => <Szakasz cim={SZ[ny].labkiosztas} id="labkiosztas"><LabkiosztasBelso ny={ny} e={e} /></Szakasz>;

type Labas = { nev: string; labak: PanelLabak; ajanlott_labak: Panel["ajanlott_labak"]; kepek: Kep[] };
export function LabkiosztasBelso({ ny, e }: { ny: Nyelv; e: Labas }) {
  const sz = SZ[ny];
  const l = e.labak;
  const rovid = e.nev.replace(/ \(.*\)$/, "");
  const vanLab = l.bal.length + l.jobb.length + l.csatlakozok.length > 0;
  const rajzok = espboardsRajzok(e);
  return (
    <>
      {vanLab && <Labkiosztas ny={ny} adat={{ nev: rovid, usb: l.usb_helye, bal: l.bal, jobb: l.jobb, balCim: l.bal_cim, jobbCim: l.jobb_cim, csatlakozok: l.csatlakozok, ajanlott: e.ajanlott_labak }} />}
      <div className="mt-6">
        {rajzok.length > 0 && <details className="nyit"><summary>{sz.reszletesRajz}</summary><div className="pb-4">{rajzok.map((k) => <Espboards ny={ny} key={k.fajl} kep={k} />)}</div></details>}
        {vanLab && <details className="nyit"><summary>{sz.tablazat}</summary><div className="grid gap-x-10 pb-4 lg:grid-cols-2">
          {l.bal.length > 0 && <LabTabla ny={ny} cim={l.bal_cim ? `${sz.bal}, ${l.bal_cim}` : sz.bal} labak={l.bal} />}
          {l.jobb.length > 0 && <LabTabla ny={ny} cim={l.jobb_cim ? `${sz.jobb}, ${l.jobb_cim}` : sz.jobb} labak={l.jobb} />}
          {l.csatlakozok.map((c) => <LabTabla ny={ny} key={c.nev} cim={c.nev} labak={c.labak} />)}
        </div></details>}
        {l.belso_bekotes && <details className="nyit"><summary>{sz.belso}</summary><table className="tabla mb-4"><tbody>{l.belso_bekotes.map((b) => <tr key={b.mi}><th scope="row" className="w-1/3">{b.mi}</th><td>{b.labak}</td></tr>)}</tbody></table></details>}
      </div>
      {l.valtozatok.map((v) => {
        const foto = fotoAdat(fotok(e).find((k) => k.felirat === v.nev));
        return (
          <div key={v.nev} className="mt-8 border-t border-vonal pt-6">
            <div className="grid items-start gap-5 sm:grid-cols-[13rem_1fr]">
              {foto && <Foto ny={ny} foto={foto} sizes="(min-width: 36rem) 210px, 92vw" rovid />}
              <div><h3 className="text-2xl font-semibold">{sz.valtozat}: {v.nev}</h3><p className="mt-1 max-w-prose">{v.megj}</p><p className="mt-1 text-halk">{sz.meret}: {v.meret}</p></div>
            </div>
            {v.bal && v.jobb && <details className="nyit mt-4"><summary>{sz.valtozatLabak(v.nev)}</summary><div className="pb-5"><Labkiosztas ny={ny} adat={{ nev: v.nev.length > 26 ? rovid : v.nev, usb: v.usb_helye ?? null, bal: v.bal, jobb: v.jobb, csatlakozok: [], ajanlott: {} }} /></div></details>}
          </div>
        );
      })}
    </>
  );
}

export const Parameterek = ({ ny, e }: { ny: Nyelv; e: Eszkoz }) => <details className="nyit"><summary>{SZ[ny].parameterek}</summary><table className="tabla mb-4"><tbody>{e.parameterek.filter((p) => p.ertek !== "–").map((p) => <tr key={p.nev}><th scope="row" className="w-2/5 sm:w-1/3">{p.nev}</th><td>{p.ertek}</td></tr>)}</tbody></table></details>;
export const Forrasok = ({ ny, e }: { ny: Nyelv; e: Eszkoz }) => <details className="nyit"><summary>{SZ[ny].forrasok}</summary><ul className="grid gap-1.5 pb-5">{e.forrasok.map((f) => <li key={f} className="[overflow-wrap:anywhere]"><a className="link" href={f} rel="noopener">{f.replace(/^https?:\/\//, "")}</a></li>)}</ul></details>;

export function Vege({ ny, e }: { ny: Nyelv; e: Eszkoz }) {
  const sz = SZ[ny], yaml = peldaYaml(ny, e);
  return (
    <>
      <div className="grid gap-x-12 md:grid-cols-2">
        {e.hogyan.length + e.tippek.length > 0 && <Szakasz cim={sz.hogyan}><Lista elemek={[...e.hogyan, ...e.tippek]} /></Szakasz>}
        {e.figyelj.length > 0 && <Szakasz cim={sz.vigyazz}><Lista elemek={e.figyelj} /></Szakasz>}
      </div>
      <section className="mt-12" aria-label={sz.reszletek}>
        <Parameterek ny={ny} e={e} />
        {yaml && <details className="nyit"><summary>{sz.peldaCim}</summary><div className="pb-5"><Kod ny={ny} darabok={yamlDarabok(yaml)} /><p className="forras">{!Array.isArray(e.labak) ? "" : sz.peldaDevkit}{e.yaml?.ellenorizve && `${sz.ellenorizve}: ${e.yaml.ellenorizve}. `}{sz.nemProbaltuk}</p></div></details>}
        <Forrasok ny={ny} e={e} />
      </section>
    </>
  );
}
