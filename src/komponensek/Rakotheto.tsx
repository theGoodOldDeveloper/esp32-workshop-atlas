import { adat, bekotesUtja, parAllapota, type Alaplap } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import type { Nyelv } from "@/lib/ut";
import { Szakasz } from "./Eszkoz";
import { Hiv } from "./Hiv";

/** „Mit köthetsz rá”: kategóriánként, mindegyik a bekötési oldalra visz. */
export function Rakotheto({ ny, panel }: { ny: Nyelv; panel: Alaplap }) {
  if (!parAllapota(panel.id, adat(ny).erzekelok[0]!.id)) return null;
  return <Szakasz cim={SZ[ny].mitKothetsz} id="mit-kothetsz-ra" bevezeto={SZ[ny].mitKothetszBev}><RakothetoLista ny={ny} panel={panel} /></Szakasz>;
}

export function RakothetoLista({ ny, panel }: { ny: Nyelv; panel: Alaplap }) {
  const { erzekelok, kategoriak } = adat(ny);
  const csoportok = Object.entries(kategoriak).map(([k, cim]) => ({ cim, lista: erzekelok.filter((e) => e.kategoria === k && parAllapota(panel.id, e.id) !== "nem") })).filter((c) => c.lista.length);
  const nem = erzekelok.filter((e) => parAllapota(panel.id, e.id) === "nem");
  return (
    <>
      <div className="columns-1 gap-10 sm:columns-2 lg:columns-3">
        {csoportok.map((c) => (
          <div key={c.cim} className="mb-6 break-inside-avoid">
            <h3 className="mb-1 text-xl font-semibold">{c.cim}</h3>
            <ul>{c.lista.map((e) => (
              <li key={e.id} className="border-t border-vonal">
                <Hiv ny={ny} href={bekotesUtja(panel.id, e.id)} className="flex items-center justify-between gap-3 py-2 hover:text-petrol hover:underline">
                  <span>{e.nev}</span>{parAllapota(panel.id, e.id) === "feltetellel" && <span className="lab lab-feltetellel shrink-0 font-rajz text-sm">{SZ[ny].allapot.feltetellel}</span>}
                </Hiv>
              </li>
            ))}</ul>
          </div>
        ))}
      </div>
      {nem.length > 0 && <p className="text-halk">{SZ[ny].ezenNemMegy}: {nem.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Hiv ny={ny} className="link" href={bekotesUtja(panel.id, e.id)}>{e.nev}</Hiv></span>)}.</p>}
    </>
  );
}
