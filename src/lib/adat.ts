// Az egyetlen hely, ahonnan az oldalak adatot kapnak. Fordításkor fut, a böngészőbe nem kerül.
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import panelekJson from "@/adatok/panelek.json";
import kijelzokJson from "@/adatok/kijelzok.json";
import erzekelokJson from "@/adatok/erzekelok.json";
import esp8266Json from "@/adatok/esp8266.json";
import kompatJson from "@/adatok/kompatibilitas.json";
import metaJson from "@/adatok/kepmeta.json";
import type { Erzekelo, Gpio, Kep, Kijelzo, KijelzoModul, KijelzoPanel, Lab, ModulLab, Panel, PanelLabak, Par } from "./sema.ts";
import { megjegyzesReszek } from "./megjegyzes.ts";
import { gpioNev } from "./yaml-csere.ts";
import type { FotoAdat, Rajz, RajzSor } from "./tipusok.ts";

export const panelek = panelekJson as unknown as Panel[];
export const kijelzok = kijelzokJson.eszkozok as unknown as Kijelzo[];
export const kijelzoCsoportok = kijelzokJson.csoportok as Record<Kijelzo["csoport"], string>;
export const erzekelok = erzekelokJson.eszkozok as unknown as Erzekelo[];
export const kategoriak = erzekelokJson.kategoriak as Record<string, string>;
export const regiPanelek = esp8266Json as unknown as Panel[];
const kompat = kompatJson as unknown as Record<string, Record<string, Par>>;

export type Alaplap = Panel | KijelzoPanel;
export const kijelzosPanelek = kijelzok.filter((k): k is KijelzoPanel => k.tipus === "panel");
/** Minden, amire érzékelő köthető, a választólisták sorrendjében. */
export const alaplapok: Alaplap[] = [...panelek, ...kijelzosPanelek, ...regiPanelek].filter((p) => p.id in kompat);
export const alaplapCsoportok = [
  { cim: "Panelek", lista: alaplapok.filter((p) => panelek.includes(p as Panel)) },
  { cim: "Kijelzős panelek", lista: alaplapok.filter((p) => "tipus" in p) },
  { cim: "Régi ESP8266", lista: alaplapok.filter((p) => regiPanelek.includes(p as Panel)) },
];

export const panelUtja = (p: Alaplap) => ("tipus" in p ? `/kijelzok/${p.id}` : regiPanelek.includes(p) ? `/regi-esp8266#${p.id}` : `/panelek/${p.id}`);
export const bekotesUtja = (panel: string, erzekelo: string) => `/bekotes/${panel}/${erzekelo}`;

export function keres1<T extends { id: string }>(lista: T[], id: string): T {
  const e = lista.find((x) => x.id === id);
  if (!e) throw new Error(`Nincs ilyen: ${id}`);
  return e;
}

export const par = (panel: string, erzekelo: string): Par | undefined => kompat[panel]?.[erzekelo];

/** Az ESPHome-példa; ahol az ESP8266 mást kíván, ott annak a saját változata. */
export function peldaYaml(e: { yaml: { fajl: string; esp8266?: string } | null }, chip?: string): string | null {
  if (!e.yaml) return null;
  return readFileSync(join(process.cwd(), "src/adatok", (chip === "ESP8266" && e.yaml.esp8266) || e.yaml.fajl), "utf8");
}

// --- képek ---
export const fotok = (e: { kepek: Kep[] }) => e.kepek.filter((k) => k.fajl.endsWith(".webp"));
export const espboardsRajzok = (e: { kepek: Kep[] }) => e.kepek.filter((k) => k.fajl.endsWith(".svg"));

export function fotoAdat(k: Kep | undefined): FotoAdat | null {
  if (!k) return null;
  const m = (metaJson as Record<string, { hatter: string; kitolt: boolean; szelesseg: number; magassag: number; szelessegek: number[] }>)[k.fajl]!;
  const valtozat = (w: number) => `/${k.fajl.replace(/\.webp$/, `-w${w}.webp`)}`;
  return {
    src: valtozat(m.szelesseg), srcSet: m.szelessegek.map((w) => `${valtozat(w)} ${w}w`).join(", "),
    // Fehér hátterű termékkép egészben látszik, a környezettel együtt fotózott kitölti a keretet.
    szelesseg: m.szelesseg, magassag: m.magassag, felirat: k.felirat, hatter: m.hatter, kitolt: m.kitolt,
    forras: { url: k.forras_url, ki: k.jogtulajdonos, licenc: k.licenc },
  };
}

// --- lábak ---
export const osszesLab = (l: PanelLabak): Lab[] => [...l.bal, ...l.jobb, ...l.csatlakozok.flatMap((c) => c.labak)];

function helye(l: PanelLabak, keresett: (x: Lab) => boolean): { lab: Lab; hely: string } | null {
  const sorok: [string, Lab[]][] = [
    [l.bal_cim ? `bal oldal, ${l.bal_cim}` : "bal oldal", l.bal],
    [l.jobb_cim ? `jobb oldal, ${l.jobb_cim}` : "jobb oldal", l.jobb],
    ...l.csatlakozok.map((c): [string, Lab[]] => [c.nev.replace(/ \(.*\)$/, ""), c.labak]),
  ];
  for (const [nev, lista] of sorok) {
    const i = lista.findIndex(keresett);
    if (i >= 0) return { lab: lista[i]!, hely: `${nev}, ${i + 1}.\u00a0láb` };
  }
  return null;
}

const TAP: Record<string, (l: Lab) => boolean> = {
  "3V3": (l) => l.tipus === "tap" && l.megjegyzes.startsWith("3,3 V"),
  "5V": (l) => l.tipus === "tap" && l.megjegyzes.startsWith("5 V"),
  GND: (l) => l.tipus === "fold",
};

function rajzSorok(modulLabak: ModulLab[], bekotes: Par["bekotes"], labak: PanelLabak): RajzSor[] {
  const ismert = osszesLab(labak).length > 0;
  return modulLabak.map((m): RajzSor => {
    const b = bekotes.find((x) => x.modul === m.nev);
    if (!m.szerep || !b) return { modul: m.nev, szerep: null, szabadon: m.hova, cel: null };
    const kozos = { modul: m.nev, szerep: m.szerep, ...(m.kozbe ? { kozbe: m.kozbe } : {}) };
    if (b.gpio === null) {
      const t = helye(labak, TAP[b.panel]!);
      if (t) return { ...kozos, cel: { nev: t.lab.felirat, hely: t.hely, alatta: ["GND", "3V3", "5V"].includes(t.lab.felirat) ? null : t.lab.megjegyzes, allapot: null } };
      return { ...kozos, cel: { nev: b.panel === "5V" && ismert ? "külön 5 V" : b.panel, hely: null, alatta: null, allapot: null } };
    }
    const g: Gpio = b.gpio;
    const t = helye(labak, (l) => l.gpio === g && l.felirat === b.panel) ?? helye(labak, (l) => l.gpio === g);
    const nev = gpioNev(g);
    return { ...kozos, cel: { nev, hely: t?.hely ?? null, alatta: b.panel !== nev ? `felirat: ${b.panel}` : null, allapot: t?.lab.allapot ?? null } };
  });
}

export function bekotesRajz(p: Alaplap, e: Erzekelo): Rajz {
  const q = par(p.id, e.id);
  if (!q) throw new Error(`Nincs adat: ${p.id} + ${e.id}`);
  const { figyelmeztetes, kell } = megjegyzesReszek(q.megjegyzes);
  return { allapot: q.allapot, sorok: q.allapot === "nem" ? [] : rajzSorok(e.labak, q.bekotes, p.labak), figyelmeztetes, kell, usb: p.labak.usb_helye };
}

/** A kijelzőmodulokhoz csak az ESP32 DevKit bekötése ismert. */
export function devkitRajz(m: KijelzoModul): Rajz {
  const devkit = keres1(panelek, "esp32-devkit");
  const bekotes = m.labak.filter((l) => l.szerep).map((l) => ({ modul: l.nev, panel: l.gpio_devkit === null ? l.szerep! : osszesLab(devkit.labak).find((x) => x.gpio === l.gpio_devkit)!.felirat, gpio: l.gpio_devkit }));
  return { allapot: "jo", sorok: rajzSorok(m.labak, bekotes, devkit.labak), figyelmeztetes: [], kell: m.kell_hozza ?? null, usb: devkit.labak.usb_helye };
}

/** Relés Guition: az adat a szövegben jelzi, hogy a panel hálózati feszültséget kap. */
export const halozati = (e: { halozati_feszultseg?: true; figyelj: string[] }) => e.halozati_feszultseg === true || e.figyelj.some((f) => /\b230 V/.test(f) && /villanyszerelő/.test(f));

export function foAdatok(e: Panel | Kijelzo | Erzekelo): { nev: string; ertek: string }[] {
  const nevek = "kategoria" in e ? ["Busz", "Táp"] : "tipus" in e ? ["Átló", "Felbontás", "Érintés"] : ["Processzor", "Bluetooth", "USB"];
  const v = nevek.flatMap((n) => e.parameterek.find((p) => p.nev === n && p.ertek !== "–") ?? []);
  if ("kategoria" in e) { const h = e.parameterek.find((p) => !["Busz", "Táp", "ESPHome-platform"].includes(p.nev)); if (h) v.push(h); }
  return v;
}

/** „ESP32 DevKit (30 lábú, DOIT V1)” → a zárójeles rész külön, kisebb sorba kerül. */
export function nevReszek(nev: string): [string, string | null] {
  const m = nev.match(/^(.+?) \((.+)\)$/);
  return m ? [m[1]!, m[2]!] : [nev, null];
}
