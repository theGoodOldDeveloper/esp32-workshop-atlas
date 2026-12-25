import type { Metadata } from "next";
import { Kartya, Kartyak, Szurheto } from "@/komponensek/Listaoldal";
import { adat } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { nyelvCimek, type Nyelv } from "@/lib/ut";

export const kijelzokMeta = (ny: Nyelv): Metadata => ({ title: SZ[ny].kijelzokMeta.title, description: SZ[ny].kijelzokMeta.description(adat(ny).kijelzok.length), alternates: nyelvCimek(ny, "/kijelzok") });

export function KijelzokLap({ ny }: { ny: Nyelv }) {
  const sz = SZ[ny], { kijelzoCsoportok, kijelzok } = adat(ny);
  const csoportok = Object.entries(kijelzoCsoportok).map(([id, cim]) => ({ id, cim, lista: kijelzok.filter((k) => k.csoport === id) }));
  return (
    <Szurheto ny={ny} cim={sz.kijelzok} bevezeto={sz.kijelzokBev(kijelzok.length)} szurok={csoportok.map((c) => ({ id: c.id, nev: sz.kijelzoSzurok[c.id] ?? c.cim }))}>
      {csoportok.map((c, i) => (
        <section key={c.id} data-sz={c.id} className="lista-szakasz" aria-labelledby={`cs-${c.id}`}>
          <h2 id={`cs-${c.id}`} className="mb-4 text-xl font-semibold sm:text-2xl">{c.cim}</h2>
          <Kartyak>{c.lista.map((k, j) => <Kartya ny={ny} key={k.id} e={k} u={`/kijelzok/${k.id}`} elso={i === 0 && j < 4} />)}</Kartyak>
        </section>
      ))}
    </Szurheto>
  );
}
