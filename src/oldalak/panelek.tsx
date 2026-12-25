import type { Metadata } from "next";
import { Hiv } from "@/komponensek/Hiv";
import { Kartya, Kartyak, Szurheto } from "@/komponensek/Listaoldal";
import { adat, keres1 } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { PANEL_SZUROK, panelSzuroi } from "@/lib/szurok";
import { nyelvCimek, type Nyelv } from "@/lib/ut";

export const panelekMeta = (ny: Nyelv): Metadata => ({ title: SZ[ny].panelekMeta.title, description: SZ[ny].panelekMeta.description(adat(ny).panelek.length), alternates: nyelvCimek(ny, "/panelek") });

export function PanelekLap({ ny }: { ny: Nyelv }) {
  const sz = SZ[ny], { panelek, regiPanelek } = adat(ny);
  return (
    <Szurheto ny={ny} cim={sz.panelek} bevezeto={sz.panelekBev(panelek.length)} szurok={PANEL_SZUROK.map((s) => ({ id: s.id, nev: sz.szurok[s.id]! }))}>
      <Kartyak>{panelek.map((p, i) => <Kartya ny={ny} key={p.id} e={p} u={`/panelek/${p.id}`} sz={panelSzuroi(keres1(adat("hu").panelek, p.id))} szint="h2" elso={i < 4} />)}</Kartyak>
      <p className="mt-14 border-t border-vonal pt-5">{sz.regiVan} <Hiv ny={ny} href="/regi-esp8266" className="link">{regiPanelek.map((p) => p.nev).join(", ")}</Hiv></p>
    </Szurheto>
  );
}
