import type { Metadata } from "next";
import { Drotrajz, Figyelmeztetesek, Halozati } from "@/komponensek/Drotrajz";
import { Hiv } from "@/komponensek/Hiv";
import { Kod } from "@/komponensek/Kod";
import { Parvalaszto } from "@/komponensek/Parvalaszto";
import { adat, bekotesRajz, bekotesUtja, fotoAdat, fotok, halozati, keres1, panelUtja, par, peldaYaml, szoveg } from "@/lib/adat";
import { parvalasztoAdat } from "@/lib/parvalaszto-adat";
import { SZ } from "@/lib/szovegek";
import { cimId, idCimbol, nyelvCimek, type Nyelv } from "@/lib/ut";
import { labCsere, yamlDarabok } from "@/lib/yaml-csere";

type P = { params: Promise<{ panel: string; erzekelo: string }> };
const paros = async (ny: Nyelv, { params }: P) => { const { panel, erzekelo } = await params; return { p: keres1(adat(ny).alaplapok, panel), e: keres1(adat(ny).erzekelok, idCimbol(ny, erzekelo)) }; };
export const bekotesUtak = (ny: Nyelv) => adat(ny).alaplapok.flatMap((p) => adat(ny).erzekelok.map((e) => ({ panel: p.id, erzekelo: cimId(ny, e.id) })));
export async function bekotesMeta(ny: Nyelv, x: P): Promise<Metadata> {
  const { p, e } = await paros(ny, x);
  return { title: SZ[ny].parCim(e.nev, p.nev), description: SZ[ny].parLeiras(e.nev, p.nev), alternates: nyelvCimek(ny, bekotesUtja(p.id, e.id)) };
}

export async function BekotesLap({ ny, ...x }: P & { ny: Nyelv }) {
  const { p, e } = await paros(ny, x), sz = SZ[ny];
  const rajz = bekotesRajz(ny, p, e), q = par(ny, p.id, e.id)!, miert = szoveg(ny, q.megjegyzes);
  return (
    <>
      <p className="csak-kepernyo flex flex-wrap gap-x-5 pt-4 text-[0.95rem]"><Hiv ny={ny} href={`/erzekelok/${e.id}`} className="link">{e.nev}</Hiv><Hiv ny={ny} href={panelUtja(p)} className="link">{p.nev}</Hiv></p>
      <h1 className="mb-5 mt-3 text-3xl font-bold sm:text-4xl print:text-2xl">{sz.parH1(e.nev)} <span className="block text-2xl font-medium text-halk sm:text-3xl print:text-lg">{sz.panel}: {p.nev}</span></h1>
      {rajz.allapot === "nem" ? (
        <div className="max-w-prose">
          <div className="rounded-lg border-l-4 border-[var(--kerulendo)] bg-[var(--kerulendo-h)] px-4 py-3"><h2 className="text-2xl font-semibold text-[var(--kerulendo)]">{sz.nemMegy}</h2><p>{miert[0]!.toUpperCase() + miert.slice(1)}.</p></div>
          <p className="mt-6 font-semibold">{sz.ezekenMegy}</p>
          <ul className="mt-1">{e.jo_panelek.slice(0, 5).map((j) => <li key={j} className="border-t border-vonal py-2"><Hiv ny={ny} className="link" href={bekotesUtja(j, e.id)}>{keres1(adat(ny).alaplapok, j).nev}</Hiv></li>)}</ul>
        </div>
      ) : (
        <div className="bekotes-lap">
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_19rem] print:contents">
            <Drotrajz ny={ny} rajz={rajz} modulNev={e.nev} panelNev={p.nev} modulFoto={fotoAdat(fotok(e)[0])} panelFoto={fotoAdat(fotok(p)[0])} />
            <div className="grid gap-3">
              {halozati(e) && <Halozati ny={ny} />}
              <Figyelmeztetesek ny={ny} lista={rajz.figyelmeztetes} kell={rajz.kell} />
              {e.figyelj.length > 0 && <div className="px-1"><h2 className="mb-1.5 text-xl font-semibold">{sz.vigyazz}</h2><ul className="lista">{e.figyelj.map((f) => <li key={f}>{f}</li>)}</ul></div>}
            </div>
          </div>
          <section className="mt-10 max-w-3xl print:mt-0">
            <h2 className="mb-3 text-xl font-semibold sm:text-2xl print:mb-1 print:text-lg">{sz.kodCim}</h2>
            <p className="mb-3">{sz.kodBev}</p>
            <Kod ny={ny} darabok={yamlDarabok(peldaYaml(ny, e, p.chip)!, labCsere(e.labak, q.bekotes))} />
            <p className="forras">{sz.kodForras}</p>
          </section>
        </div>
      )}
      <section className="csak-kepernyo mt-12 border-t border-vonal pt-6"><h2 className="mb-3 text-2xl font-semibold">{sz.masikPar}</h2><Parvalaszto ny={ny} adat={parvalasztoAdat(ny, false)} panel={p.id} erzekelo={e.id} kepes={false} /></section>
    </>
  );
}
