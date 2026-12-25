import type { Metadata } from "next";
import { BekotesValaszto } from "@/komponensek/BekotesValaszto";
import { Fej, Lista, Szakasz, Vege } from "@/komponensek/Eszkoz";
import { Hiv } from "@/komponensek/Hiv";
import { alaplapCsoportok, bekotesRajz, bekotesUtja, erzekelok, fotoAdat, fotok, keres1, par } from "@/lib/adat";

export const dynamicParams = false;
export const generateStaticParams = () => erzekelok.map(({ id }) => ({ id }));
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const e = keres1(erzekelok, (await params).id);
  return { title: `${e.nev} bekötése`, description: e.alcim };
}

export default async function Oldal({ params }: P) {
  const e = keres1(erzekelok, (await params).id);
  const csoportok = alaplapCsoportok
    .map((c) => ({ cim: c.cim, lista: c.lista.filter((p) => par(p.id, e.id)!.allapot !== "nem") }))
    .filter((c) => c.lista.length);
  const nem = alaplapCsoportok.flatMap((c) => c.lista).filter((p) => par(p.id, e.id)!.allapot === "nem");
  return (
    <>
      <Fej e={e} vissza={{ u: "/erzekelok", n: "Érzékelők" }} />
      <Szakasz cim="Mire jó"><Lista ket elemek={e.mire_jo} /></Szakasz>
      <Szakasz cim="Bekötés" id="bekotes">
        <BekotesValaszto erzekelo={e.id} modulNev={e.nev} modulFoto={fotoAdat(fotok(e)[0])} kezdo={csoportok[0]!.lista[0]!.id}
          csoportok={csoportok.map((c) => ({ cim: c.cim, lista: c.lista.map((p) => ({ id: p.id, nev: p.nev, foto: fotoAdat(fotok(p)[0]), rajz: bekotesRajz(p, e) })) }))} />
      </Szakasz>
      <Szakasz cim="Mire kötheted" id="mire-kotheted" bevezeto="Ezekhez a panelekhez megvan a bekötés és a kód.">
        <div className={`grid gap-x-10 gap-y-6 sm:grid-cols-2 ${csoportok.length > 2 ? "lg:grid-cols-3" : ""}`}>
          {csoportok.map((c) => (
            <div key={c.cim}>
              <h3 className="mb-1 text-xl font-semibold">{c.cim}</h3>
              <ul>{c.lista.map((p) => (
                <li key={p.id} className="border-t border-vonal"><Hiv href={bekotesUtja(p.id, e.id)} className="flex items-center justify-between gap-3 py-2 hover:text-petrol hover:underline"><span>{p.nev}</span>{par(p.id, e.id)!.allapot === "feltetellel" && <span className="lab lab-feltetellel shrink-0 font-cim text-sm">feltétellel</span>}</Hiv></li>
              ))}</ul>
            </div>
          ))}
        </div>
        {nem.length > 0 && <p className="mt-4 text-halk">Ezeken nem megy: {nem.map((p, i) => <span key={p.id}>{i > 0 && ", "}<Hiv className="link" href={bekotesUtja(p.id, e.id)}>{p.nev}</Hiv></span>)}.</p>}
      </Szakasz>
      <Vege e={e} />
    </>
  );
}
