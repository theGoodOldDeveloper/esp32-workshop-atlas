import { bekotesUtja, erzekelok, kategoriak, par, type Alaplap } from "@/lib/adat";
import { Szakasz } from "./Eszkoz";
import { Hiv } from "./Hiv";

/** „Mit köthetsz rá”: kategóriánként, mindegyik a bekötési oldalra visz. */
export function Rakotheto({ panel }: { panel: Alaplap }) {
  if (!par(panel.id, erzekelok[0]!.id)) return null;
  return <Szakasz cim="Mit köthetsz rá" id="mit-kothetsz-ra" bevezeto="Válassz egyet, és megkapod a bekötést ehhez a panelhez, kész kóddal."><RakothetoLista panel={panel} /></Szakasz>;
}

export function RakothetoLista({ panel }: { panel: Alaplap }) {
  const csoportok = Object.entries(kategoriak).map(([k, cim]) => ({ cim, lista: erzekelok.filter((e) => e.kategoria === k && par(panel.id, e.id)!.allapot !== "nem") })).filter((c) => c.lista.length);
  const nem = erzekelok.filter((e) => par(panel.id, e.id)!.allapot === "nem");
  return (
    <>
      <div className="columns-1 gap-10 sm:columns-2 lg:columns-3">
        {csoportok.map((c) => (
          <div key={c.cim} className="mb-6 break-inside-avoid">
            <h3 className="mb-1 text-xl font-semibold">{c.cim}</h3>
            <ul>{c.lista.map((e) => (
              <li key={e.id} className="border-t border-vonal">
                <Hiv href={bekotesUtja(panel.id, e.id)} className="flex items-center justify-between gap-3 py-2 hover:text-petrol hover:underline">
                  <span>{e.nev}</span>{par(panel.id, e.id)!.allapot === "feltetellel" && <span className="lab lab-feltetellel shrink-0 font-rajz text-sm">feltétellel</span>}
                </Hiv>
              </li>
            ))}</ul>
          </div>
        ))}
      </div>
      {nem.length > 0 && <p className="text-halk">Ezen a panelen nem megy: {nem.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Hiv className="link" href={bekotesUtja(panel.id, e.id)}>{e.nev}</Hiv></span>)}.</p>}
    </>
  );
}
