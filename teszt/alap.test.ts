import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { keres, type Talalat } from "../src/lib/ekezet.ts";
import { megjegyzesReszek } from "../src/lib/megjegyzes.ts";
import { labCsere, yamlSzoveg } from "../src/lib/yaml-csere.ts";
import type { Erzekelo, Panel, Par } from "../src/lib/sema.ts";
import { ut, masikUt } from "../src/lib/ut.ts";
import { fordito, type Szotar } from "../src/lib/fordit.ts";
import { PANEL_SZUROK, panelSzuroi } from "../src/lib/szurok.ts";

const json = (f: string) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const index = json("public/kereso.json") as Talalat[];
const erzekelok = json("src/adatok/erzekelok.json").eszkozok as Erzekelo[];
const kompat = json("src/adatok/kompatibilitas.json") as Record<string, Record<string, Par>>;

test("a kereső ékezet nélkül és hétköznapi szavakkal is talál", () => {
  const elso = (k: string) => keres(index, k)[0]?.u;
  assert.equal(elso("sárga kijelző"), "/kijelzok/cyd-2432s028");
  assert.equal(elso("sarga kijelzo"), "/kijelzok/cyd-2432s028");
  assert.equal(elso("ld 2410"), "/erzekelok/ld2410");
  assert.equal(elso("nodemcu v3"), "/regi-esp8266#nodemcu-esp8266");
  assert.equal(elso("vezetékes"), "/panelek/wt32-eth01");
  for (const k of ["mozgás", "páratartalom", "paratartalom", "hőmérő"]) assert.match(elso(k)!, /^\/erzekelok\//, k);
  assert.deepEqual(keres(index, "qqqq"), []);
});

test("az angol kereső hétköznapi angol szavakkal talál", () => {
  const en = json("public/search.json") as Talalat[], elso = (k: string) => keres(en, k)[0]?.u;
  assert.equal(elso("yellow display"), "/kijelzok/cyd-2432s028");
  assert.equal(elso("ld 2410"), "/erzekelok/ld2410");
  assert.equal(elso("relay"), "/erzekelok/rele-modul");
  for (const k of ["motion", "humidity", "thermometer", "water leak"]) assert.match(elso(k)!, /^\/erzekelok\//, k);
  assert.deepEqual(en.map((x) => x.u), index.map((x) => x.u));
});

test("minden címnek megvan a másik nyelvű párja, oda és vissza", () => {
  for (const u of ["/", "/regi-esp8266", ...index.map((x) => x.u), "/bekotes/esp32-devkit/rele-modul"]) {
    assert.equal(masikUt(ut("hu", u.split("#")[0]!)), ut("en", u.split("#")[0]!));
    assert.equal(masikUt(ut("en", u.split("#")[0]!)), ut("hu", u.split("#")[0]!));
  }
  assert.equal(ut("en", "/regi-esp8266#esp-01s"), "/en/old-esp8266#esp-01s");
  assert.equal(ut("en", "/erzekelok/talajnedvesseg"), "/en/sensors/soil-moisture");
});

test("az angol példákban csak a nevek mások: a lábak, a beállítások és a sorok azonosak", () => {
  const f = fordito(json("src/adatok/angol.json") as Szotar);
  for (const e of erzekelok) {
    const hu = readFileSync(new URL(`../src/adatok/${e.yaml!.fajl}`, import.meta.url), "utf8"), en = f.yaml(hu);
    const vaz = (y: string) => y.split("\n").map((s) => s.replace(/".*"|: [a-z_]+$/, "").trim());
    assert.deepEqual(vaz(en), vaz(hu), e.id);
    const nevek = [...en.matchAll(/name: "(.+)"/g)].map((m) => m[1]);
    assert.equal(new Set(nevek).size, nevek.length, `${e.id}: két azonos név`);
  }
  assert.deepEqual([...f.hianyzik], []);
});

test("a megjegyzés szövegéből nem vész el semmi", () => {
  const r = megjegyzesReszek("GPIO20: soros napló és feltöltés; GPIO21: soros napló és feltöltés; kell hozzá: 4,7 kΩ a DQ és a 3V3 közé");
  assert.deepEqual(r, { figyelmeztetes: [{ labak: ["GPIO20", "GPIO21"], szoveg: "soros napló és feltöltés" }], kell: "4,7 kΩ a DQ és a 3V3 közé" });
  assert.equal(megjegyzesReszek("GPIO15: SD-kártya; induláskor magas").figyelmeztetes[0]!.szoveg, "SD-kártya; induláskor magas");
});

test("a lábcsere egyszerre történik, nem egymás után", () => {
  const csere = new Map([[26, 27], [27, 26]] as const);
  assert.equal(yamlSzoveg("a: GPIO26\nb: GPIO27", csere), "a: GPIO27\nb: GPIO26\n");
  assert.throws(() => yamlSzoveg("a: GPIO5", csere));
});

test("minden pár kódjában pontosan a kompatibilitas.json lábai szerepelnek", () => {
  let n = 0;
  for (const [panel, sor] of Object.entries(kompat)) for (const e of erzekelok) {
    const par = sor[e.id]!;
    if (par.allapot === "nem") continue;
    const y = yamlSzoveg(readFileSync(new URL(`../src/adatok/${e.yaml!.fajl}`, import.meta.url), "utf8"), labCsere(e.labak, par.bekotes));
    const kodban = new Set([...y.matchAll(/GPIO(\d+)|\bpin: (A0)/g)].map((m) => m[1] ?? m[2]));
    assert.deepEqual([...kodban].sort(), [...new Set(par.bekotes.flatMap((b) => b.gpio ?? []).map(String))].sort(), `${panel} + ${e.id}`);
    n++;
  }
  assert.ok(n > 1400);
});

test("a panelszűrők a várt paneleket adják", () => {
  const panelek = json("src/adatok/panelek.json") as Panel[];
  const kapott = Object.fromEntries(PANEL_SZUROK.map((s) => [s.id, panelek.filter((p) => panelSzuroi(p).includes(s.id)).map((p) => p.id)]));
  assert.deepEqual(kapott, {
    kicsi: ["esp32-c3-supermini", "xiao-esp32c3", "m5stack-atom", "xiao-esp32s3", "xiao-esp32c6", "esp32-s3-supermini", "m5stack-atoms3"],
    akkus: ["xiao-esp32c3", "xiao-esp32s3", "xiao-esp32c6", "esp32-s3-supermini", "olimex-esp32-poe-iso"],
    vezetekes: ["olimex-esp32-poe-iso", "wt32-eth01"], thread: ["esp32-c6", "xiao-esp32c6"], kamera: ["xiao-esp32s3", "esp32-cam"],
  });
});
