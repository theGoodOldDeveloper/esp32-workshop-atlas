import type { Metadata } from "next";
import { Kartya, Kartyak, Szurheto } from "@/komponensek/Listaoldal";
import { erzekelok, kategoriak } from "@/lib/adat";

export const metadata: Metadata = { title: "Érzékelők ESP32-höz", description: `${erzekelok.length} érzékelő és kiegészítő fotóval, bekötéssel és kész ESPHome-kóddal.` };

export default function Oldal() {
  const csoportok = Object.entries(kategoriak).map(([id, cim]) => ({ id, cim, lista: erzekelok.filter((e) => e.kategoria === id).sort((a, b) => Number(b.kiemelt) - Number(a.kiemelt)) }));
  return (
    <Szurheto cim="Érzékelők" bevezeto={`${erzekelok.length} érzékelő és kiegészítő, bekötéssel és kész ESPHome-kóddal.`} szurok={csoportok.map((c) => ({ id: c.id, nev: c.cim }))}>
      {csoportok.map((c, i) => (
        <section key={c.id} data-sz={c.id} className="lista-szakasz" aria-labelledby={`cs-${c.id}`}>
          <h2 id={`cs-${c.id}`} className="mb-4 text-xl font-semibold sm:text-2xl">{c.cim}</h2>
          <Kartyak>{c.lista.map((e, j) => <Kartya key={e.id} e={e} u={`/erzekelok/${e.id}`} kezdd={e.kiemelt} elso={i === 0 && j < 4} />)}</Kartyak>
        </section>
      ))}
    </Szurheto>
  );
}
