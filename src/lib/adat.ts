// Az egyetlen hely, ahonnan az oldalak adatot kapnak. Fordításkor fut, a böngészőbe nem kerül.
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import panelekJson from "@/adatok/panelek.json";
import kijelzokJson from "@/adatok/kijelzok.json";
import erzekelokJson from "@/adatok/erzekelok.json";
import esp8266Json from "@/adatok/esp8266.json";
import kompatJson from "@/adatok/kompatibilitas.json";
import kepekJson from "@/adatok/kepek.json";
import metaJson from "@/adatok/kepmeta.json";
import angolJson from "@/adatok/angol.json";
import type { Erzekelo, Gpio, Kep, Kijelzo, KijelzoModul, KijelzoPanel, Lab, ModulLab, Panel, PanelLabak, Par } from "./sema.ts";
import { fordito, type Szotar } from "./fordit.ts";
import { megjegyzesReszek } from "./megjegyzes.ts";
import { SZ } from "./szovegek.ts";
import type { Nyelv } from "./ut.ts";
import { gpioNev } from "./yaml-csere.ts";
import type { FotoAdat, Rajz, RajzSor } from "./tipusok.ts";

type Eszkozok = { csoportok: Record<string, string>; eszkozok: unknown };
const nyersKompat = kompatJson as unknown as Record<string, Record<string, Par>>;
const szotar = angolJson as unknown as Szotar;
const angol = fordito(szotar);
/** Az adatok egy szövege a kért nyelven. */
export const szoveg = (ny: Nyelv, s: string) => (ny === "en" ? angol.t(s) : s);

export type Alaplap = Panel | KijelzoPanel;
function keszit(ny: Nyelv) {
  const f = <T,>(x: unknown): T => (ny === "en" ? angol.mely(x) : x) as T, s = SZ[ny];
  const panelek = f<Panel[]>(panelekJson), kijelzok = f<Kijelzo[]>((kijelzokJson as Eszkozok).eszkozok), regiPanelek = f<Panel[]>(esp8266Json);
  /** Minden, amire érzékelő köthető, a választólisták sorrendjében. */
  const csoportok = [{ cim: s.panelek, lista: panelek as Alaplap[] }, { cim: s.kijelzosPanelek, lista: kijelzok.filter((k): k is KijelzoPanel => k.tipus === "panel") as Alaplap[] }, { cim: s.regi, lista: regiPanelek as Alaplap[] }]
    .map((c) => ({ cim: c.cim, lista: c.lista.filter((p) => p.id in nyersKompat) }));
  return {
    panelek, kijelzok, regiPanelek,
    kijelzoCsoportok: f<Record<Kijelzo["csoport"], string>>(kijelzokJson.csoportok),
    erzekelok: f<Erzekelo[]>(erzekelokJson.eszkozok), kategoriak: f<Record<string, string>>(erzekelokJson.kategoriak),
    kepek: f<Record<string, Omit<Kep, "fajl">>>(kepekJson),
    alaplapCsoportok: csoportok, alaplapok: csoportok.flatMap((c) => c.lista),
  };
}
const kesz = { hu: keszit("hu"), en: keszit("en") };
export const adat = (ny: Nyelv) => kesz[ny];

export const panelUtja = (p: Alaplap) => ("tipus" in p ? `/kijelzok/${p.id}` : p.chip === "ESP8266" ? `/regi-esp8266#${p.id}` : `/panelek/${p.id}`);
export const bekotesUtja = (panel: string, erzekelo: string) => `/bekotes/${panel}/${erzekelo}`;

export function keres1<T extends { id: string }>(lista: T[], id: string): T {
  const e = lista.find((x) => x.id === id);
  if (!e) throw new Error(`Nincs ilyen: ${id}`);
  return e;
}

/** A `megjegyzes` mindig magyar, mert a szövegéből olvassuk ki a részeit: kiíráskor kell fordítani. */
export function par(ny: Nyelv, panel: string, erzekelo: string): Par | undefined {
  const p = nyersKompat[panel]?.[erzekelo];
  return p && ny === "en" ? { ...p, bekotes: angol.mely(p.bekotes) } : p;
}
export const parAllapota = (panel: string, erzekelo: string) => nyersKompat[panel]?.[erzekelo]?.allapot;

/** Az ESPHome-példa; ahol az ESP8266 mást kíván, ott annak a saját változata. */
export function peldaYaml(ny: Nyelv, e: { yaml: { fajl: string; esp8266?: string } | null }, chip?: string): string | null {
  if (!e.yaml) return null;
  const y = readFileSync(join(process.cwd(), "src/adatok", (chip === "ESP8266" && e.yaml.esp8266) || e.yaml.fajl), "utf8");
  return ny === "en" ? angol.yaml(y) : y;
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

function helye(ny: Nyelv, l: PanelLabak, keresett: (x: Lab) => boolean): { lab: Lab; hely: string } | null {
  const s = SZ[ny];
  const sorok: [string, Lab[]][] = [
    [l.bal_cim ? `${s.balKis}, ${l.bal_cim}` : s.balKis, l.bal],
    [l.jobb_cim ? `${s.jobbKis}, ${l.jobb_cim}` : s.jobbKis, l.jobb],
    ...l.csatlakozok.map((c): [string, Lab[]] => [c.nev.replace(/ \(.*\)$/, ""), c.labak]),
  ];
  for (const [nev, lista] of sorok) {
    const i = lista.findIndex(keresett);
    if (i >= 0) return { lab: lista[i]!, hely: `${nev}, ${s.hanyadik(i + 1)}` };
  }
  return null;
}

const TAP: Record<string, (l: Lab) => boolean> = {
  "3V3": (l) => l.tipus === "tap" && /^3[,.]3 V/.test(l.megjegyzes),
  "5V": (l) => l.tipus === "tap" && l.megjegyzes.startsWith("5 V"),
  GND: (l) => l.tipus === "fold",
};

function rajzSorok(ny: Nyelv, modulLabak: ModulLab[], bekotes: Par["bekotes"], labak: PanelLabak): RajzSor[] {
  const ismert = osszesLab(labak).length > 0;
  return modulLabak.map((m): RajzSor => {
    const b = bekotes.find((x) => x.modul === m.nev);
    if (!m.szerep || !b) return { modul: m.nev, szerep: null, szabadon: m.hova, ures: m.hova === szoveg(ny, "szabadon marad"), cel: null };
    const kozos = { modul: m.nev, szerep: m.szerep, ...(m.kozbe ? { kozbe: m.kozbe } : {}) };
    if (b.gpio === null) {
      const t = helye(ny, labak, TAP[b.panel]!);
      if (t) return { ...kozos, cel: { nev: t.lab.felirat, hely: t.hely, alatta: ["GND", "3V3", "5V"].includes(t.lab.felirat) ? null : t.lab.megjegyzes, allapot: null } };
      return { ...kozos, cel: { nev: b.panel === "5V" && ismert ? SZ[ny].kulon5V : b.panel, hely: null, alatta: null, allapot: null } };
    }
    const g: Gpio = b.gpio;
    const t = helye(ny, labak, (l) => l.gpio === g && l.felirat === b.panel) ?? helye(ny, labak, (l) => l.gpio === g);
    const nev = gpioNev(g);
    return { ...kozos, cel: { nev, hely: t?.hely ?? null, alatta: b.panel !== nev ? `${SZ[ny].felirat}: ${b.panel}` : null, allapot: t?.lab.allapot ?? null } };
  });
}

export function bekotesRajz(ny: Nyelv, p: Alaplap, e: Erzekelo): Rajz {
  const q = par(ny, p.id, e.id);
  if (!q) throw new Error(`Nincs adat: ${p.id} + ${e.id}`);
  const { figyelmeztetes, kell } = megjegyzesReszek(q.megjegyzes);
  return { allapot: q.allapot, sorok: q.allapot === "nem" ? [] : rajzSorok(ny, e.labak, q.bekotes, p.labak), figyelmeztetes: figyelmeztetes.map((f) => ({ ...f, szoveg: szoveg(ny, f.szoveg) })), kell: kell && szoveg(ny, kell), usb: p.labak.usb_helye };
}

/** A kijelzőmodulokhoz csak az ESP32 DevKit bekötése ismert. */
export function devkitRajz(ny: Nyelv, m: KijelzoModul): Rajz {
  const devkit = keres1(adat(ny).panelek, "esp32-devkit");
  const bekotes = m.labak.filter((l) => l.szerep).map((l) => ({ modul: l.nev, panel: l.gpio_devkit === null ? l.szerep! : osszesLab(devkit.labak).find((x) => x.gpio === l.gpio_devkit)!.felirat, gpio: l.gpio_devkit }));
  return { allapot: "jo", sorok: rajzSorok(ny, m.labak, bekotes, devkit.labak), figyelmeztetes: [], kell: m.kell_hozza ?? null, usb: devkit.labak.usb_helye };
}

/** Relés Guition: az adat a szövegben jelzi, hogy a panel hálózati feszültséget kap. */
export const halozati = (e: { halozati_feszultseg?: true; figyelj: string[] }) => e.halozati_feszultseg === true || e.figyelj.some((f) => /\b230 V/.test(f) && /villanyszerelő|electrician/.test(f));

export function foAdatok(ny: Nyelv, e: Panel | Kijelzo | Erzekelo): { nev: string; ertek: string }[] {
  const nevek = "kategoria" in e ? ["Busz", "Táp"] : "tipus" in e ? ["Átló", "Felbontás", "Érintés"] : ["Processzor", "Bluetooth", "USB"], sz = (n: string) => szoveg(ny, n);
  const v = nevek.flatMap((n) => e.parameterek.find((p) => p.nev === sz(n) && p.ertek !== "–") ?? []);
  if ("kategoria" in e) { const h = e.parameterek.find((p) => !["Busz", "Táp", "ESPHome-platform"].map(sz).includes(p.nev)); if (h) v.push(h); }
  return v;
}

/** „ESP32 DevKit (30 lábú, DOIT V1)” → a zárójeles rész külön, kisebb sorba kerül. */
export function nevReszek(nev: string): [string, string | null] {
  const m = nev.match(/^(.+?) \((.+)\)$/);
  return m ? [m[1]!, m[2]!] : [nev, null];
}
