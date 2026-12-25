import type { Metadata } from "next";
import { Fej, LabkiosztasSzakasz, Lista, Szakasz, Vege } from "@/komponensek/Eszkoz";
import { Rakotheto } from "@/komponensek/Rakotheto";
import { keres1, panelek } from "@/lib/adat";

export const dynamicParams = false;
export const generateStaticParams = () => panelek.map(({ id }) => ({ id }));
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = keres1(panelek, (await params).id);
  return { title: `${p.nev} lábkiosztás`, description: p.alcim };
}

export default async function Oldal({ params }: P) {
  const p = keres1(panelek, (await params).id);
  return (
    <>
      <Fej e={p} vissza={{ u: "/panelek", n: "Panelek" }} />
      <Szakasz cim="Mire jó"><Lista ket elemek={p.mire_jo} /></Szakasz>
      <LabkiosztasSzakasz e={p} />
      <Rakotheto panel={p} />
      <Vege e={p} />
    </>
  );
}
