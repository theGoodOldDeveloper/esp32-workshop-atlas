// Átmásolja a new-data csomagot a web/ alá, és ellenőrzi.
//   npm run adatok      másolás + ellenőrzés (forrás: ADAT_FORRAS, alapból ../Dokumentacio/new-data)
//   npm run ellenoriz   csak a már átmásolt adat ellenőrzése (ezt futtatja a build is)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Fajlok, type Erzekelo, type Gpio, type Kijelzo, type Lab, type Panel, type PanelLabak } from "../src/lib/sema.ts";
import { megjegyzesReszek } from "../src/lib/megjegyzes.ts";
import { labCsere, yamlSzoveg } from "../src/lib/yaml-csere.ts";
import { elteroSzamok, fordito, type Szotar } from "../src/lib/fordit.ts";
import { SZ } from "../src/lib/szovegek.ts";
import type { Nyelv } from "../src/lib/ut.ts";
import { keresoSzoveg } from "../src/lib/ekezet.ts";
import kulcsszavak from "../src/lib/kulcsszavak.json" with { type: "json" };

const GYOKER = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FORRAS = resolve(process.env.ADAT_FORRAS ?? join(GYOKER, "../Dokumentacio/new-data"));
const CSAK = process.argv.includes("--csak-ellenorzes");
const ADAT = join(GYOKER, "src/adatok");
const KEPEK = join(GYOKER, "public/kepek");
const SZELESSEGEK = [320, 480, 720];
type KepMeta = { hatter: string; kitolt: boolean; szelesseg: number; magassag: number; szelessegek: number[] };

const hibak: string[] = [];
const hiba = (hol: string, mi: string) => { hibak.push(`${hol}: ${mi}`); };
const olvas = (f: string) => readFileSync(f, "utf8");
const fajlok = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? fajlok(join(d, e.name)) : [join(d, e.name)]);
const ut = (alap: string, f: string) => relative(alap, f).replaceAll("\\", "/");

function betolt(mappa: string) {
  const be = <K extends keyof typeof Fajlok>(nev: K) => {
    const r = Fajlok[nev].safeParse(JSON.parse(olvas(join(mappa, `${nev}.json`))));
    if (!r.success) { for (const i of r.error.issues.slice(0, 20)) hiba(`${nev}.json ${i.path.join(".")}`, i.message); return null; }
    return r.data;
  };
  const d = { panelek: be("panelek"), kijelzok: be("kijelzok"), erzekelok: be("erzekelok"), esp8266: be("esp8266"), kompatibilitas: be("kompatibilitas"), kepek: be("kepek") };
  if (hibak.length) befejez();
  return d as { panelek: Panel[]; kijelzok: { csoportok: Record<string, string>; eszkozok: Kijelzo[] }; erzekelok: { kategoriak: Record<string, string>; eszkozok: Erzekelo[] }; esp8266: Panel[]; kompatibilitas: Record<string, Record<string, import("../src/lib/sema.ts").Par>>; kepek: Record<string, unknown> };
}

const osszesLab = (l: PanelLabak): Lab[] => [...l.bal, ...l.jobb, ...l.csatlakozok.flatMap((c) => c.labak)];

/** `gyoker` alatt vannak a kepek/ és yaml/ mappák, `adatMappa` a JSON-oké. */
function ellenoriz(adatMappa: string, kepGyoker: string, yamlGyoker: string) {
  const d = betolt(adatMappa);
  const csoportok: [string, (Panel | Kijelzo | Erzekelo)[]][] = [["panelek", d.panelek], ["kijelzok", d.kijelzok.eszkozok], ["erzekelok", d.erzekelok.eszkozok], ["esp8266", d.esp8266]];

  // Képek: minden hivatkozott fájl létezik, és minden meglévő fájlnak van forrása.
  const hivatkozott = new Set<string>();
  for (const [cs, lista] of csoportok) {
    const idk = new Set<string>();
    for (const e of lista) {
      const hol = `${cs}/${e.id}`;
      if (idk.has(e.id)) hiba(hol, "kétszer szereplő azonosító");
      idk.add(e.id);
      for (const k of e.kepek) {
        hivatkozott.add(k.fajl);
        if (!existsSync(join(kepGyoker, k.fajl))) hiba(hol, `hiányzó kép: ${k.fajl}`);
        const { fajl, ...adat } = k;
        if (JSON.stringify(d.kepek[fajl]) !== JSON.stringify(adat)) hiba(hol, `a kép forrása eltér a kepek.json-tól: ${fajl}`);
        if (fajl.endsWith(".webp") && !(k.szelesseg && k.magassag)) hiba(hol, `nincs képméret: ${fajl}`);
      }
      for (const y of e.yaml ? [e.yaml.fajl, ...("esp8266" in e.yaml ? [e.yaml.esp8266!] : [])] : []) if (!existsSync(join(yamlGyoker, y))) hiba(hol, `hiányzó példa: ${y}`);
      if ((e.meret === null) !== (e.meret_forras === null)) hiba(hol, "méret és méretforrás csak együtt lehet");
    }
  }
  for (const f of Object.keys(d.kepek)) if (!hivatkozott.has(f)) hiba("kepek.json", `egyik eszköz sem használja: ${f}`);
  for (const f of fajlok(join(kepGyoker, "kepek"))) {
    const u = ut(kepGyoker, f);
    if (!/-w\d+\.webp$/.test(u) && !(u in d.kepek)) hiba("kepek/", `forrás nélküli kép: ${u}`);
  }

  // Érzékelők: a példa minden lábszáma szerepel a lábak között.
  const erz = new Map(d.erzekelok.eszkozok.map((e) => [e.id, e]));
  const peldak = new Map<string, string>();
  for (const e of erz.values()) {
    const hol = `erzekelok/${e.id}`;
    if (!(e.kategoria in d.erzekelok.kategoriak)) hiba(hol, `ismeretlen kategória: ${e.kategoria}`);
    if (new Set(e.labak.map((l) => l.nev)).size !== e.labak.length) hiba(hol, "azonos nevű lábak");
    if (!e.yaml || !existsSync(join(yamlGyoker, e.yaml.fajl))) { hiba(hol, "nincs ESPHome-példa"); continue; }
    const y = olvas(join(yamlGyoker, e.yaml.fajl));
    peldak.set(e.id, y);
    const labak = new Set(e.labak.flatMap((l) => l.gpio_devkit ?? []));
    const yl = new Set([...y.matchAll(/GPIO(\d+)/g)].map((m) => Number(m[1])));
    for (const g of yl) if (!labak.has(g)) hiba(hol, `a példa GPIO${g} lába nincs a bekötésben`);
    for (const g of labak) if (!yl.has(g)) hiba(hol, `a GPIO${g} láb nincs a példában`);
  }

  // Kompatibilitás: minden panel × minden érzékelő, létező lábakra.
  const panelek = new Map<string, { labak: PanelLabak; ajanlott_labak: Record<string, Gpio> }>();
  for (const p of [...d.panelek, ...d.esp8266, ...d.kijelzok.eszkozok]) if (!Array.isArray(p.labak)) panelek.set(p.id, p as Panel);
  let parok = 0;
  for (const [pid, sor] of Object.entries(d.kompatibilitas)) {
    const p = panelek.get(pid);
    if (!p) { hiba("kompatibilitas.json", `ismeretlen panel: ${pid}`); continue; }
    const lista = osszesLab(p.labak);
    for (const eid of Object.keys(sor)) if (!erz.has(eid)) hiba(`kompatibilitas ${pid}`, `ismeretlen érzékelő: ${eid}`);
    for (const e of erz.values()) {
      const par = sor[eid(e)], hol = `kompatibilitas ${pid} + ${e.id}`;
      if (!par) { hiba(hol, "hiányzó pár"); continue; }
      parok++;
      const r = megjegyzesReszek(par.megjegyzes);
      if (par.allapot === "nem") {
        if (par.bekotes.length || !par.megjegyzes) hiba(hol, "a nem használható párhoz indoklás kell, bekötés nem");
        if (!(pid in e.nem_jo_panelek)) hiba(hol, "hiányzik a nem_jo_panelek közül");
        continue;
      }
      if (!e.jo_panelek.includes(pid)) hiba(hol, "hiányzik a jo_panelek közül");
      if ((par.allapot === "feltetellel") !== (par.megjegyzes !== "")) hiba(hol, "a feltétel és a megjegyzés nem jár együtt");
      if ((r.kell ?? undefined) !== e.kell_hozza) hiba(hol, "a szükséges alkatrész eltér az érzékelőétől");
      const kellene = e.labak.filter((l) => l.szerep).map((l) => l.nev).join("|");
      if (par.bekotes.map((b) => b.modul).join("|") !== kellene) hiba(hol, "a bekötött lábak eltérnek a modul lábaitól");
      for (const b of par.bekotes) {
        if (b.gpio === null) { if (!["3V3", "5V", "GND"].includes(b.panel)) hiba(hol, `ismeretlen táplálás: ${b.panel}`); continue; }
        if (!lista.length) continue; // a Waveshare e-papír meghajtónak nincs lábrajza az adatokban
        const talalt = lista.filter((l) => l.gpio === b.gpio);
        if (!talalt.length) hiba(hol, `a GPIO${b.gpio} nincs kivezetve`);
        else if (talalt.some((l) => l.allapot === "kerulendo")) hiba(hol, `a GPIO${b.gpio} nem használható láb`);
        else if (!talalt.some((l) => l.felirat === b.panel)) hiba(hol, `a GPIO${b.gpio} felirata eltér: ${b.panel}`);
      }
      const gk = par.bekotes.flatMap((b) => b.gpio ?? []);
      if (new Set(gk).size !== gk.length) hiba(hol, "egy lábra két drót jut");
      try { if (peldak.has(e.id)) yamlSzoveg(peldak.get(e.id)!, labCsere(e.labak, par.bekotes)); } catch (x) { hiba(hol, (x as Error).message); }
    }
  }
  for (const e of erz.keys()) if (!(e in kulcsszavak.erzekelo)) hiba("kulcsszavak.json", `nincs keresőszó: ${e}`);
  for (const e of Object.keys(kulcsszavak.erzekelo)) if (!erz.has(e)) hiba("kulcsszavak.json", `ismeretlen érzékelő: ${e}`);
  return { d, parok, csoportok };
}

/** Az angol szótár teljes-e: minden adat és minden példa végigmegy ugyanazon a fordítón, amit az oldal használ. */
function angolEllenorzes(d: ReturnType<typeof betolt>, szotarFajl: string, yamlGyoker: string) {
  const sz = JSON.parse(olvas(szotarFajl)) as Szotar, f = fordito(sz);
  const a = f.mely(d);
  for (const sor of Object.values(d.kompatibilitas)) for (const p of Object.values(sor)) {
    const r = megjegyzesReszek(p.megjegyzes);
    for (const x of r.figyelmeztetes) f.t(x.szoveg);
    if (r.kell) f.t(r.kell);
  }
  for (const y of fajlok(join(yamlGyoker, "yaml"))) f.yaml(olvas(y));
  for (const h of f.hianyzik) hiba("angol.json", `nincs angol párja: ${h}`);
  for (const [h, x] of elteroSzamok(sz)) hiba("angol.json", `eltérő szám: ${h} → ${x}`);
  for (const [h, x] of Object.entries(sz.szovegek)) if (/[őűŐŰ]|\b(és|vagy|kell|nincs)\b/.test(x)) hiba("angol.json", `magyarul maradt: ${h}`);
  for (const e of d.erzekelok.eszkozok) if (!sz.keresoszavak[e.id]) hiba("angol.json", `nincs keresőszó: ${e.id}`);
  return { a, sz };
}
const eid = (e: Erzekelo) => e.id;

function befejez(): never {
  console.error(`\n${hibak.length} hiba az adatokban:\n` + hibak.slice(0, 60).map((h) => `  ✗ ${h}`).join("\n"));
  console.error("\nA javítás helye: Dokumentacio/new-data/_generator, utána: python _generator/build.py .");
  process.exit(1);
}

/** A megjelenített képváltozatok. A fehér hátterű termékképről lekerül az üres szegély, és minden
 *  kép megkapja a saját szélének színét: ezzel olvad össze a fotó a keretével. */
async function kepekKeszitese(kepek: string[]) {
  const sharp = (await import("sharp")).default;
  const szelSzin = async (b: Buffer) => {
    const N = 64, { data } = await sharp(b).resize(N, N, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
    const szel: number[][] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 2 || y < 2 || x > N - 3 || y > N - 3) { const i = (y * N + x) * 3; szel.push([data[i]!, data[i + 1]!, data[i + 2]!]); }
    const szin = [0, 1, 2].map((c) => szel.map((p) => p[c]!).sort((a, b) => a - b)[szel.length >> 1]!);
    return { szin, egyszinu: szel.filter((p) => p.every((v, c) => Math.abs(v - szin[c]!) < 14)).length / szel.length > 0.7 };
  };
  const meta: Record<string, KepMeta> = {};
  for (const k of kepek) {
    const f = join(GYOKER, "public", k);
    let b = await sharp(f).flatten({ background: "#fff" }).png().toBuffer();
    let { szin } = await szelSzin(b);
    const feher = Math.min(...szin) >= 238;
    if (feher) {
      b = await sharp(b).trim({ background: "#fff", threshold: 20 }).png().toBuffer();
      const uj = await szelSzin(b);
      if (uj.egyszinu && Math.min(...uj.szin) >= 205) szin = uj.szin;
    }
    const { width, height } = await sharp(b).metadata();
    const legnagyobb = Math.min(width, 1200);
    const szelessegek = [...SZELESSEGEK.filter((w) => w < legnagyobb), legnagyobb];
    for (const w of szelessegek) await sharp(b).resize(w).webp({ quality: 80 }).toFile(f.replace(/\.webp$/, `-w${w}.webp`));
    meta[k] = { hatter: "#" + szin.map((v) => v.toString(16).padStart(2, "0")).join(""), kitolt: !feher, szelesseg: legnagyobb, magassag: Math.round((height * legnagyobb) / width), szelessegek };
  }
  writeFileSync(join(ADAT, "kepmeta.json"), JSON.stringify(meta, null, 1) + "\n");
}

function keresoIndex(ny: Nyelv, fajl: string, d: ReturnType<typeof betolt>, szavak: Record<string, string>) {
  const s = SZ[ny];
  const sor = (tipus: string, utv: string, e: Panel | Kijelzo | Erzekelo, extra: string) => ({
    t: tipus, u: `/${utv}${e.id}`, n: e.nev, a: e.alcim, s: keresoSzoveg(extra),
    k: keresoSzoveg([...e.mire_jo, ...e.parameterek.flatMap((p) => p.ertek === "–" ? [] : [p.nev, p.ertek])].join(" ")),
  });
  const index = [
    ...d.panelek.map((p) => sor(s.panel, "panelek/", p, p.labak.valtozatok.map((v) => v.nev).join(" "))),
    ...d.esp8266.map((p) => sor(ny === "hu" ? "Régi panel" : "Old board", "regi-esp8266#", p, ny === "hu" ? "régi" : "old")),
    ...d.kijelzok.eszkozok.map((k) => sor(ny === "hu" ? "Kijelző" : "Display", "kijelzok/", k, d.kijelzok.csoportok[k.csoport]!)),
    ...d.erzekelok.eszkozok.map((e) => sor(s.erzekelo, "erzekelok/", e, `${d.erzekelok.kategoriak[e.kategoria]} ${szavak[e.id]}`)),
  ];
  writeFileSync(join(GYOKER, "public", fajl), JSON.stringify(index));
}

if (CSAK) {
  const { d, parok } = ellenoriz(ADAT, join(GYOKER, "public"), ADAT);
  angolEllenorzes(d, join(ADAT, "angol.json"), ADAT);
  const meta = JSON.parse(olvas(join(ADAT, "kepmeta.json"))) as Record<string, KepMeta>;
  for (const k of Object.keys(d.kepek).filter((k) => k.endsWith(".webp"))) {
    if (!meta[k]) hiba("kepmeta.json", `hiányzik: ${k}`);
    else for (const w of meta[k].szelessegek) if (!existsSync(join(GYOKER, "public", k.replace(/\.webp$/, `-w${w}.webp`)))) hiba("kepmeta.json", `nincs ${w} széles változat: ${k}`);
  }
  if (hibak.length) befejez();
  console.log(`Az adatok rendben: ${d.panelek.length} panel, ${d.kijelzok.eszkozok.length} kijelző, ${d.erzekelok.eszkozok.length} érzékelő, ${parok} pár, ${Object.keys(d.kepek).length} kép.`);
} else {
  if (!existsSync(FORRAS) || !statSync(FORRAS).isDirectory()) { console.error(`Nincs meg az adatcsomag: ${FORRAS}`); process.exit(1); }
  const SZOTAR = join(FORRAS, "_generator/angol.json");
  const { d, parok } = ellenoriz(join(FORRAS, "adatok"), FORRAS, FORRAS);
  const { a, sz } = angolEllenorzes(d, SZOTAR, FORRAS);
  if (hibak.length) befejez(); // hibás adat nem írja felül a jót
  rmSync(ADAT, { recursive: true, force: true }); rmSync(KEPEK, { recursive: true, force: true });
  mkdirSync(ADAT, { recursive: true });
  for (const f of Object.keys(Fajlok)) cpSync(join(FORRAS, "adatok", `${f}.json`), join(ADAT, `${f}.json`));
  cpSync(SZOTAR, join(ADAT, "angol.json"));
  cpSync(join(FORRAS, "yaml"), join(ADAT, "yaml"), { recursive: true });
  cpSync(join(FORRAS, "kepek"), KEPEK, { recursive: true });
  await kepekKeszitese(Object.keys(d.kepek).filter((k) => k.endsWith(".webp")));
  keresoIndex("hu", "kereso.json", d, kulcsszavak.erzekelo);
  keresoIndex("en", "search.json", a, sz.keresoszavak);
  console.log(`Átmásolva és ellenőrizve: ${d.panelek.length} panel, ${d.kijelzok.eszkozok.length} kijelző, ${d.erzekelok.eszkozok.length} érzékelő, ${d.esp8266.length} régi panel, ${parok} pár, ${Object.keys(d.kepek).length} kép.`);
}
