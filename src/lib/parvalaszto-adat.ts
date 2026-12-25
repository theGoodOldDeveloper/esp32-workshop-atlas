import "server-only";
import type { ParvalasztoAdat } from "@/komponensek/Parvalaszto";
import { alaplapCsoportok, erzekelok, fotoAdat, fotok, kategoriak } from "./adat";

export const parvalasztoAdat = (kepekkel: boolean): ParvalasztoAdat => ({
  panelek: alaplapCsoportok.map((c) => ({ cim: c.cim, lista: c.lista.map((p) => ({ id: p.id, nev: p.nev, foto: kepekkel ? fotoAdat(fotok(p)[0]) : null })) })),
  erzekelok: Object.entries(kategoriak).map(([k, cim]) => ({
    cim, lista: erzekelok.filter((e) => e.kategoria === k).map((e) => ({ id: e.id, nev: e.nev, foto: kepekkel ? fotoAdat(fotok(e)[0]) : null, szerepek: e.labak.flatMap((l) => l.szerep ?? []), nem: Object.keys(e.nem_jo_panelek) })),
  })),
});
