import type { Metadata } from "next";
import { Drotrajz, Figyelmeztetesek } from "@/komponensek/Drotrajz";
import { Fej, LabkiosztasSzakasz, Lista, Szakasz, Vege } from "@/komponensek/Eszkoz";
import { Rakotheto } from "@/komponensek/Rakotheto";
import { adat, devkitRajz, fotoAdat, fotok, keres1 } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { cimId, idCimbol, nyelvCimek, type Nyelv } from "@/lib/ut";

type P = { params: Promise<{ id: string }> };
const egy = async (ny: Nyelv, { params }: P) => keres1(adat(ny).kijelzok, idCimbol(ny, (await params).id));
export const kijelzoUtak = (ny: Nyelv) => adat(ny).kijelzok.map((x) => ({ id: cimId(ny, x.id) }));
export async function kijelzoMeta(ny: Nyelv, x: P): Promise<Metadata> {
  const k = await egy(ny, x);
  return { title: k.tipus === "panel" ? SZ[ny].labkiosztasOldal(k.nev) : SZ[ny].bekotesOldal(k.nev), description: k.alcim, alternates: nyelvCimek(ny, `/kijelzok/${k.id}`) };
}

export async function KijelzoLap({ ny, ...x }: P & { ny: Nyelv }) {
  const sz = SZ[ny], k = await egy(ny, x);
  const devkit = keres1(adat(ny).panelek, "esp32-devkit");
  return (
    <>
      <Fej ny={ny} e={k} vissza={{ u: "/kijelzok", n: sz.kijelzok }} />
      <Szakasz cim={sz.mireJo}><Lista ket elemek={k.mire_jo} /></Szakasz>
      {k.tipus === "panel" ? <><LabkiosztasSzakasz ny={ny} e={k} /><Rakotheto ny={ny} panel={k} /></> : (
        <Szakasz cim={sz.bekotes} id="bekotes">
          <div className="grid gap-4">
            <Drotrajz ny={ny} rajz={devkitRajz(ny, k)} modulNev={k.nev} panelNev={devkit.nev} modulFoto={fotoAdat(fotok(k)[0])} panelFoto={fotoAdat(fotok(devkit)[0])} />
            <Figyelmeztetesek ny={ny} lista={[]} kell={k.kell_hozza ?? null} />
          </div>
        </Szakasz>
      )}
      <Vege ny={ny} e={k} />
    </>
  );
}
