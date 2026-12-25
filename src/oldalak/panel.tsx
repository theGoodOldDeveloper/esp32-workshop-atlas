import type { Metadata } from "next";
import { Fej, LabkiosztasSzakasz, Lista, Szakasz, Vege } from "@/komponensek/Eszkoz";
import { Rakotheto } from "@/komponensek/Rakotheto";
import { adat, keres1 } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { cimId, idCimbol, nyelvCimek, type Nyelv } from "@/lib/ut";

type P = { params: Promise<{ id: string }> };
const egy = async (ny: Nyelv, { params }: P) => keres1(adat(ny).panelek, idCimbol(ny, (await params).id));
export const panelUtak = (ny: Nyelv) => adat(ny).panelek.map((x) => ({ id: cimId(ny, x.id) }));
export async function panelMeta(ny: Nyelv, x: P): Promise<Metadata> {
  const p = await egy(ny, x);
  return { title: SZ[ny].labkiosztasOldal(p.nev), description: p.alcim, alternates: nyelvCimek(ny, `/panelek/${p.id}`) };
}

export async function PanelLap({ ny, ...x }: P & { ny: Nyelv }) {
  const sz = SZ[ny], p = await egy(ny, x);
  return (
    <>
      <Fej ny={ny} e={p} vissza={{ u: "/panelek", n: sz.panelek }} />
      <Szakasz cim={sz.mireJo}><Lista ket elemek={p.mire_jo} /></Szakasz>
      <LabkiosztasSzakasz ny={ny} e={p} />
      <Rakotheto ny={ny} panel={p} />
      <Vege ny={ny} e={p} />
    </>
  );
}
