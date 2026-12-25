import type { Metadata } from "next";
import { Drotrajz, Figyelmeztetesek, Halozati } from "@/komponensek/Drotrajz";
import { Hiv } from "@/komponensek/Hiv";
import { Kod } from "@/komponensek/Kod";
import { Parvalaszto } from "@/komponensek/Parvalaszto";
import { alaplapok, bekotesRajz, bekotesUtja, erzekelok, fotoAdat, fotok, halozati, keres1, panelUtja, par, peldaYaml } from "@/lib/adat";
import { parvalasztoAdat } from "@/lib/parvalaszto-adat";
import { labCsere, yamlDarabok } from "@/lib/yaml-csere";

export const dynamicParams = false;
export const generateStaticParams = () => alaplapok.flatMap((p) => erzekelok.map((e) => ({ panel: p.id, erzekelo: e.id })));
type P = { params: Promise<{ panel: string; erzekelo: string }> };
const adat = async ({ params }: P) => { const { panel, erzekelo } = await params; return { p: keres1(alaplapok, panel), e: keres1(erzekelok, erzekelo) }; };
export async function generateMetadata(x: P): Promise<Metadata> {
  const { p, e } = await adat(x);
  return { title: `${e.nev} bekötése: ${p.nev}`, description: `Melyik drót hova megy, és a kész ESPHome-kód: ${e.nev} és ${p.nev}.` };
}

export default async function Oldal(x: P) {
  const { p, e } = await adat(x);
  const rajz = bekotesRajz(p, e), q = par(p.id, e.id)!;
  return (
    <>
      <p className="csak-kepernyo flex flex-wrap gap-x-5 pt-4 text-[0.95rem]"><Hiv href={`/erzekelok/${e.id}`} className="link">{e.nev}</Hiv><Hiv href={panelUtja(p)} className="link">{p.nev}</Hiv></p>
      <h1 className="mb-5 mt-3 text-3xl font-bold sm:text-4xl print:text-2xl">{e.nev} bekötése <span className="block text-2xl font-medium text-halk sm:text-3xl print:text-lg">Panel: {p.nev}</span></h1>
      {rajz.allapot === "nem" ? (
        <div className="max-w-prose">
          <div className="rounded-lg border-l-4 border-[var(--kerulendo)] bg-[var(--kerulendo-h)] px-4 py-3"><h2 className="text-2xl font-semibold text-[var(--kerulendo)]">Ez a páros nem megy</h2><p>{q.megjegyzes[0]!.toUpperCase() + q.megjegyzes.slice(1)}.</p></div>
          <p className="mt-6 font-semibold">Ezeken a paneleken megy:</p>
          <ul className="mt-1">{e.jo_panelek.slice(0, 5).map((j) => <li key={j} className="border-t border-vonal py-2"><Hiv className="link" href={bekotesUtja(j, e.id)}>{keres1(alaplapok, j).nev}</Hiv></li>)}</ul>
        </div>
      ) : (
        <div className="bekotes-lap">
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_19rem] print:contents">
            <Drotrajz rajz={rajz} modulNev={e.nev} panelNev={p.nev} modulFoto={fotoAdat(fotok(e)[0])} panelFoto={fotoAdat(fotok(p)[0])} />
            <div className="grid gap-3">
              {halozati(e) && <Halozati />}
              <Figyelmeztetesek lista={rajz.figyelmeztetes} kell={rajz.kell} />
              {e.figyelj.length > 0 && <div className="px-1"><h2 className="mb-1.5 text-xl font-semibold">Mire vigyázz</h2><ul className="lista">{e.figyelj.map((f) => <li key={f}>{f}</li>)}</ul></div>}
            </div>
          </div>
          <section className="mt-10 max-w-3xl print:mt-0">
            <h2 className="mb-3 text-xl font-semibold sm:text-2xl print:mb-1 print:text-lg">ESPHome-kód</h2>
            <p className="mb-3">Másold az eszközöd beállításai alá. A kiemelt lábszámok már ehhez a panelhez tartoznak.</p>
            <Kod darabok={yamlDarabok(peldaYaml(e, p.chip)!, labCsere(e.labak, q.bekotes))} />
            <p className="forras">Az ESPHome ellenőrzőjén átment (2026.12.2), valódi hardveren nem próbáltuk.</p>
          </section>
        </div>
      )}
      <section className="csak-kepernyo mt-12 border-t border-vonal pt-6"><h2 className="mb-3 text-2xl font-semibold">Másik párost nézel?</h2><Parvalaszto adat={parvalasztoAdat(false)} panel={p.id} erzekelo={e.id} kepes={false} /></section>
    </>
  );
}
