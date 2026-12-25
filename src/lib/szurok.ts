// A panelek szűrői. Mind az adatfájlok szövegéből következik, külön lista nincs hozzá.
// A magyar adatot kell átadni: a szűrő annak a szavait keresi.
import type { Panel } from "./sema.ts";

const parameter = (p: Panel, nev: string) => p.parameterek.find((x) => x.nev === nev)?.ertek ?? "";
/** A `meret` első mérete milliméterben: „kb. 62,7 × 25,4 mm” → [62.7, 25.4] */
const oldalak = (p: Panel) => (p.meret?.match(/[\d,]+(?: × [\d,]+)+/)?.[0] ?? "").split(" × ").filter(Boolean).map((x) => Number(x.replace(",", ".")));

export const PANEL_SZUROK: { id: string; jo: (p: Panel) => boolean }[] = [
  { id: "kicsi", jo: (p) => { const o = oldalak(p); return o.length > 0 && Math.max(...o) <= 25; } },
  { id: "akkus", jo: (p) => /LiPo|akku/.test(parameter(p, "Táp")) },
  { id: "vezetekes", jo: (p) => /PoE|vezetékes/.test(`${p.alcim} ${parameter(p, "Táp")}`) },
  { id: "thread", jo: (p) => /Thread/.test(parameter(p, "Egyéb rádió, extra")) },
  { id: "kamera", jo: (p) => /kamera,|kamerával/.test(p.alcim) },
];
export const panelSzuroi = (p: Panel) => PANEL_SZUROK.filter((s) => s.jo(p)).map((s) => s.id);
