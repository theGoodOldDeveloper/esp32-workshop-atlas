import type { Metadata } from "next";
import { Drotrajz, Figyelmeztetesek } from "@/komponensek/Drotrajz";
import { Fej, LabkiosztasSzakasz, Lista, Szakasz, Vege } from "@/komponensek/Eszkoz";
import { Rakotheto } from "@/komponensek/Rakotheto";
import { devkitRajz, fotoAdat, fotok, keres1, kijelzok, panelek } from "@/lib/adat";

export const dynamicParams = false;
export const generateStaticParams = () => kijelzok.map(({ id }) => ({ id }));
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const k = keres1(kijelzok, (await params).id);
  return { title: `${k.nev} ${k.tipus === "panel" ? "lábkiosztás" : "bekötés"}`, description: k.alcim };
}

export default async function Oldal({ params }: P) {
  const k = keres1(kijelzok, (await params).id);
  const devkit = keres1(panelek, "esp32-devkit");
  return (
    <>
      <Fej e={k} vissza={{ u: "/kijelzok", n: "Kijelzők" }} />
      <Szakasz cim="Mire jó"><Lista ket elemek={k.mire_jo} /></Szakasz>
      {k.tipus === "panel" ? <><LabkiosztasSzakasz e={k} /><Rakotheto panel={k} /></> : (
        <Szakasz cim="Bekötés" id="bekotes">
          <div className="grid gap-4">
            <Drotrajz rajz={devkitRajz(k)} modulNev={k.nev} panelNev={devkit.nev} modulFoto={fotoAdat(fotok(k)[0])} panelFoto={fotoAdat(fotok(devkit)[0])} />
            <Figyelmeztetesek lista={[]} kell={k.kell_hozza ?? null} />
          </div>
        </Szakasz>
      )}
      <Vege e={k} />
    </>
  );
}
