import type { Metadata } from "next";
import { Hiv } from "@/komponensek/Hiv";
import { Kartya, Kartyak, Szurheto } from "@/komponensek/Listaoldal";
import { panelek, regiPanelek } from "@/lib/adat";
import { PANEL_SZUROK, panelSzuroi } from "@/lib/szurok";

export const metadata: Metadata = { title: "ESP32 panelek", description: `${panelek.length} ESP32 panel fotóval, mérettel és kattintható lábkiosztással.` };

export default function Oldal() {
  return (
    <Szurheto cim="Panelek" bevezeto={`${panelek.length} ESP32 panel, mindegyik kattintható lábkiosztással.`} szurok={PANEL_SZUROK}>
      <Kartyak>{panelek.map((p, i) => <Kartya key={p.id} e={p} u={`/panelek/${p.id}`} sz={panelSzuroi(p)} szint="h2" elso={i < 4} />)}</Kartyak>
      <p className="mt-14 border-t border-vonal pt-5">Régi ESP8266-od van? <Hiv href="/regi-esp8266" className="link">{regiPanelek.map((p) => p.nev).join(", ")}</Hiv></p>
    </Szurheto>
  );
}
