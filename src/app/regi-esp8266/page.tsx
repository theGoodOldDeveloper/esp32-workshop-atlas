import type { Metadata } from "next";
import { Forrasok, LabkiosztasBelso, Lista, Parameterek } from "@/komponensek/Eszkoz";
import { Foto } from "@/komponensek/Foto";
import { Hiv } from "@/komponensek/Hiv";
import { RakothetoLista } from "@/komponensek/Rakotheto";
import { fotoAdat, fotok, regiPanelek } from "@/lib/adat";

export const metadata: Metadata = { title: "Régi ESP8266 panelek", description: `Lábkiosztás és bekötés: ${regiPanelek.map((p) => p.nev).join(", ")}.` };

const Resz = ({ cim, elemek }: { cim: string; elemek: string[] }) => elemek.length > 0 && <div><h3 className="mb-3 text-2xl font-semibold">{cim}</h3><Lista elemek={elemek} /></div>;

export default function Oldal() {
  return (
    <>
      <p className="pt-4 text-[0.95rem]"><Hiv href="/panelek" className="link">Panelek</Hiv></p>
      <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">Régi ESP8266 panelek</h1>
      <p className="mt-2 max-w-prose text-xl leading-snug text-halk">Ha már van ilyened, itt a lábkiosztása, és hogy mit köthetsz rá.</p>
      {regiPanelek.map((p, i) => (
        <section key={p.id} id={p.id} className="mt-10 border-t border-vonal pt-8" aria-labelledby={`${p.id}-cim`}>
          <div className="grid items-start gap-x-8 gap-y-4 sm:grid-cols-[16rem_1fr]">
            <Foto foto={fotoAdat(fotok(p)[0])!} rovid elso={i === 0} sizes="(min-width: 36rem) 256px, 92vw" />
            <div>
              <h2 id={`${p.id}-cim`} className="text-3xl font-semibold sm:text-4xl">{p.nev}</h2>
              <p className="mt-2 text-xl leading-snug">{p.alcim}</p>
              {p.meret && <p className="mt-2 text-halk">Méret: {p.meret} ({p.meret_forras})</p>}
              <div className="mt-4"><Lista elemek={p.mire_jo} /></div>
            </div>
          </div>
          <h3 className="mb-3 mt-8 text-2xl font-semibold">Lábkiosztás</h3>
          <LabkiosztasBelso e={p} />
          <div className="mt-8 grid gap-x-12 gap-y-6 md:grid-cols-2"><Resz cim="Hogyan használd" elemek={[...p.hogyan, ...p.tippek]} /><Resz cim="Mire vigyázz" elemek={p.figyelj} /></div>
          <div className="mt-8">
            <details className="nyit"><summary>Mit köthetsz rá</summary><div className="pb-5 pt-2"><RakothetoLista panel={p} /></div></details>
            <Parameterek e={p} />
            <Forrasok e={p} />
          </div>
        </section>
      ))}
    </>
  );
}
