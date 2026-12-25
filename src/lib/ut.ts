// Két nyelv, két címsor: /hu/panelek/... és /en/boards/... A kódban, az adatokban és a
// keresőindexben mindenhol a magyar út szerepel nyelv nélkül; ez a fájl fordítja le.
export type Nyelv = "hu" | "en";
export const NYELVEK: Nyelv[] = ["hu", "en"];

const ANGOL: Record<string, string> = {
  panelek: "boards", kijelzok: "displays", erzekelok: "sensors", bekotes: "wiring", forrasok: "sources", "regi-esp8266": "old-esp8266",
  talajnedvesseg: "soil-moisture", vizszivargas: "water-leak", "ir-vevo": "ir-receiver", "rele-modul": "relay-module", "gc9a01-kerek": "gc9a01-round",
};
const MAGYAR = Object.fromEntries(Object.entries(ANGOL).map(([h, a]) => [a, h]));

/** Egy eszköz azonosítója a címsorban, és vissza. */
export const cimId = (ny: Nyelv, id: string) => (ny === "en" ? ANGOL[id] ?? id : id);
export const idCimbol = (ny: Nyelv, cim: string) => (ny === "en" ? MAGYAR[cim] ?? cim : cim);

export const ut = (ny: Nyelv, u: string) => (u === "/" ? `/${ny}` : `/${ny}` + u.split("/").map((r) => cimId(ny, r)).join("/").replace(/^\/([^/#]+)#/, (_, r: string) => `/${cimId(ny, r)}#`));
/** Ugyanaz az oldal a másik nyelven. */
export const masikUt = (cim: string) => {
  const [, ny, ...reszek] = cim.split("/") as ["", Nyelv, ...string[]];
  return ut(ny === "en" ? "hu" : "en", "/" + reszek.map((r) => idCimbol(ny, r)).join("/"));
};
/** A keresőknek: melyik cím melyik nyelvhez tartozik. */
export const nyelvCimek = (ny: Nyelv, u: string) => ({ canonical: ut(ny, u), languages: { hu: ut("hu", u), en: ut("en", u), "x-default": ut("en", u) } });
