import type { Metadata } from "next";
import { Forrasok, LabkiosztasBelso, Lista, Parameterek } from "@/komponensek/Eszkoz";
import { Foto } from "@/komponensek/Foto";
import { Hiv } from "@/komponensek/Hiv";
import { RakothetoLista } from "@/komponensek/Rakotheto";
import { adat, fotoAdat, fotok } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { nyelvCimek, type Nyelv } from "@/lib/ut";

export const regiMeta = (ny: Nyelv): Metadata => ({ title: SZ[ny].regiCim, description: SZ[ny].regiLeiras(adat(ny).regiPanelek.map((p) => p.nev).join(", ")), alternates: nyelvCimek(ny, "/regi-esp8266") });

const Resz = ({ cim, elemek }: { cim: string; elemek: string[] }) => elemek.length > 0 && <div><h3 className="mb-3 text-2xl font-semibold">{cim}</h3><Lista elemek={elemek} /></div>;

export function RegiLap({ ny }: { ny: Nyelv }) {
  const sz = SZ[ny], { regiPanelek } = adat(ny);
  return (
    <>
      <p className="pt-4 text-[0.95rem]"><Hiv ny={ny} href="/panelek" className="link">{sz.panelek}</Hiv></p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{sz.regiCim}</h1>
      <p className="mt-2 max-w-prose text-xl leading-snug text-halk">{sz.regiBev}</p>
      {regiPanelek.map((p, i) => (
        <section key={p.id} id={p.id} className="mt-10 border-t border-vonal pt-8" aria-labelledby={`${p.id}-cim`}>
          <div className="grid items-start gap-x-8 gap-y-4 sm:grid-cols-[16rem_1fr]">
            <Foto ny={ny} foto={fotoAdat(fotok(p)[0])!} rovid elso={i === 0} sizes="(min-width: 36rem) 256px, 92vw" />
            <div>
              <h2 id={`${p.id}-cim`} className="text-2xl font-semibold">{p.nev}</h2>
              <p className="mt-2 text-xl leading-snug">{p.alcim}</p>
              {p.meret && <p className="mt-2 text-halk">{sz.meret}: {p.meret} ({p.meret_forras})</p>}
              <div className="mt-4"><Lista elemek={p.mire_jo} /></div>
            </div>
          </div>
          <h3 className="mb-3 mt-8 text-2xl font-semibold">{sz.labkiosztas}</h3>
          <LabkiosztasBelso ny={ny} e={p} />
          <div className="mt-8 grid gap-x-12 gap-y-6 md:grid-cols-2"><Resz cim={sz.hogyan} elemek={[...p.hogyan, ...p.tippek]} /><Resz cim={sz.vigyazz} elemek={p.figyelj} /></div>
          <div className="mt-8">
            <details className="nyit"><summary>{sz.mitKothetsz}</summary><div className="pb-5 pt-2"><RakothetoLista ny={ny} panel={p} /></div></details>
            <Parameterek ny={ny} e={p} />
            <Forrasok ny={ny} e={p} />
          </div>
        </section>
      ))}
    </>
  );
}
