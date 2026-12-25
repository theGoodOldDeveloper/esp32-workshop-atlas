import type { Metadata } from "next";
import { Kartya, Kartyak, Szurheto } from "@/komponensek/Listaoldal";
import { kijelzoCsoportok, kijelzok } from "@/lib/adat";

export const metadata: Metadata = { title: "Kijelzők ESP32-höz", description: `${kijelzok.length} érintős, sima és e-papír kijelző fotóval, mérettel és bekötéssel.` };
const NEV: Record<string, string> = { erintos: "Érintős", sima: "Sima", epapir: "E-papír" };

export default function Oldal() {
  const csoportok = Object.entries(kijelzoCsoportok).map(([id, cim]) => ({ id, cim, lista: kijelzok.filter((k) => k.csoport === id) }));
  return (
    <Szurheto cim="Kijelzők" bevezeto={`${kijelzok.length} kijelző: van, amiben benne van az ESP32, és van, amit te kötsz a panelre.`} szurok={csoportok.map((c) => ({ id: c.id, nev: NEV[c.id] ?? c.cim }))}>
      {csoportok.map((c, i) => (
        <section key={c.id} data-sz={c.id} className="lista-szakasz" aria-labelledby={`cs-${c.id}`}>
          <h2 id={`cs-${c.id}`} className="mb-4 text-xl font-semibold sm:text-2xl">{c.cim}</h2>
          <Kartyak>{c.lista.map((k, j) => <Kartya key={k.id} e={k} u={`/kijelzok/${k.id}`} elso={i === 0 && j < 4} />)}</Kartyak>
        </section>
      ))}
    </Szurheto>
  );
}
