import type { Metadata } from "next";
import { Kartya, Kartyak, Szurheto } from "@/komponensek/Listaoldal";
import { adat } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { nyelvCimek, type Nyelv } from "@/lib/ut";

export const erzekelokMeta = (ny: Nyelv): Metadata => ({ title: SZ[ny].erzekelokMeta.title, description: SZ[ny].erzekelokMeta.description(adat(ny).erzekelok.length), alternates: nyelvCimek(ny, "/erzekelok") });

export function ErzekelokLap({ ny }: { ny: Nyelv }) {
  const sz = SZ[ny], { erzekelok, kategoriak } = adat(ny);
  const csoportok = Object.entries(kategoriak).map(([id, cim]) => ({ id, cim, lista: erzekelok.filter((e) => e.kategoria === id).sort((a, b) => Number(b.kiemelt) - Number(a.kiemelt)) }));
  return (
    <Szurheto ny={ny} cim={sz.erzekelok} bevezeto={sz.erzekelokBev(erzekelok.length)} szurok={csoportok.map((c) => ({ id: c.id, nev: c.cim }))}>
      {csoportok.map((c, i) => (
        <section key={c.id} data-sz={c.id} className="lista-szakasz" aria-labelledby={`cs-${c.id}`}>
          <h2 id={`cs-${c.id}`} className="mb-4 text-xl font-semibold sm:text-2xl">{c.cim}</h2>
          <Kartyak>{c.lista.map((e, j) => <Kartya ny={ny} key={e.id} e={e} u={`/erzekelok/${e.id}`} kezdd={e.kiemelt} elso={i === 0 && j < 4} />)}</Kartyak>
        </section>
      ))}
    </Szurheto>
  );
}
