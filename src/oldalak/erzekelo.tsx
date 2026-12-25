import type { Metadata } from "next";
import { BekotesValaszto } from "@/komponensek/BekotesValaszto";
import { Fej, Lista, Szakasz, Vege } from "@/komponensek/Eszkoz";
import { Hiv } from "@/komponensek/Hiv";
import { adat, bekotesRajz, bekotesUtja, fotoAdat, fotok, keres1, parAllapota } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { cimId, idCimbol, nyelvCimek, type Nyelv } from "@/lib/ut";

type P = { params: Promise<{ id: string }> };
const egy = async (ny: Nyelv, { params }: P) => keres1(adat(ny).erzekelok, idCimbol(ny, (await params).id));
export const erzekeloUtak = (ny: Nyelv) => adat(ny).erzekelok.map((x) => ({ id: cimId(ny, x.id) }));
export async function erzekeloMeta(ny: Nyelv, x: P): Promise<Metadata> {
  const e = await egy(ny, x);
  return { title: SZ[ny].bekoteseOldal(e.nev), description: e.alcim, alternates: nyelvCimek(ny, `/erzekelok/${e.id}`) };
}

export async function ErzekeloLap({ ny, ...x }: P & { ny: Nyelv }) {
  const sz = SZ[ny], e = await egy(ny, x);
  const { alaplapCsoportok } = adat(ny);
  const csoportok = alaplapCsoportok
    .map((c) => ({ cim: c.cim, lista: c.lista.filter((p) => parAllapota(p.id, e.id) !== "nem") }))
    .filter((c) => c.lista.length);
  const nem = alaplapCsoportok.flatMap((c) => c.lista).filter((p) => parAllapota(p.id, e.id) === "nem");
  return (
    <>
      <Fej ny={ny} e={e} vissza={{ u: "/erzekelok", n: sz.erzekelok }} />
      <Szakasz cim={sz.mireJo}><Lista ket elemek={e.mire_jo} /></Szakasz>
      <Szakasz cim={sz.bekotes} id="bekotes">
        <BekotesValaszto ny={ny} erzekelo={e.id} modulNev={e.nev} modulFoto={fotoAdat(fotok(e)[0])} kezdo={csoportok[0]!.lista[0]!.id}
          csoportok={csoportok.map((c) => ({ cim: c.cim, lista: c.lista.map((p) => ({ id: p.id, nev: p.nev, foto: fotoAdat(fotok(p)[0]), rajz: bekotesRajz(ny, p, e) })) }))} />
      </Szakasz>
      <Szakasz cim={sz.mireKotheted} id="mire-kotheted" bevezeto={sz.mireKothetedBev}>
        <div className={`grid gap-x-10 gap-y-6 sm:grid-cols-2 ${csoportok.length > 2 ? "lg:grid-cols-3" : ""}`}>
          {csoportok.map((c) => (
            <div key={c.cim}>
              <h3 className="mb-1 text-xl font-semibold">{c.cim}</h3>
              <ul>{c.lista.map((p) => (
                <li key={p.id} className="border-t border-vonal"><Hiv ny={ny} href={bekotesUtja(p.id, e.id)} className="flex items-center justify-between gap-3 py-2 hover:text-petrol hover:underline"><span>{p.nev}</span>{parAllapota(p.id, e.id) === "feltetellel" && <span className="lab lab-feltetellel shrink-0 font-cim text-sm">{sz.allapot.feltetellel}</span>}</Hiv></li>
              ))}</ul>
            </div>
          ))}
        </div>
        {nem.length > 0 && <p className="mt-4 text-halk">{sz.ezekenNemMegy}: {nem.map((p, i) => <span key={p.id}>{i > 0 && ", "}<Hiv ny={ny} className="link" href={bekotesUtja(p.id, e.id)}>{p.nev}</Hiv></span>)}.</p>}
      </Szakasz>
      <Vege ny={ny} e={e} />
    </>
  );
}
