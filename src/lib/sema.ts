// Az adatfájlok pontos alakja. Ismeretlen vagy hiányzó mezőnél az ellenőrzés megáll.
import { z } from "zod";

const szoveg = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const gpio = z.union([z.number().int().min(0).max(60), z.literal("A0")]);

export const KepSema = z.strictObject({
  fajl: z.string().regex(/^kepek\/[a-z0-9]+\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|svg)$/),
  felirat: szoveg,
  forras_url: z.url({ protocol: /^https?$/ }),
  jogtulajdonos: szoveg,
  licenc: szoveg,
  szelesseg: z.number().int().positive().optional(),
  magassag: z.number().int().positive().optional(),
});

export const LabSema = z.strictObject({
  gpio: gpio.nullable(),
  felirat: szoveg,
  tipus: z.enum(["gpio", "tap", "fold", "vezerlo", "nc"]),
  allapot: z.enum(["szabad", "feltetellel", "kerulendo"]).nullable(),
  funkciok: z.array(szoveg),
  megjegyzes: z.string(),
}).refine((l) => (l.tipus === "gpio") === (l.gpio !== null && l.allapot !== null), "gpio lábnak szám és állapot kell, másnak nem lehet");

const usb = z.enum(["fent", "lent"]).nullable();

export const PanelLabakSema = z.strictObject({
  usb_helye: usb,
  bal: z.array(LabSema),
  jobb: z.array(LabSema),
  csatlakozok: z.array(z.strictObject({ nev: szoveg, labak: z.array(LabSema).min(1) })),
  bal_cim: szoveg.optional(),
  jobb_cim: szoveg.optional(),
  abra: szoveg.optional(),
  belso_bekotes: z.array(z.strictObject({ mi: szoveg, labak: szoveg })).optional(),
  valtozatok: z.array(z.strictObject({
    nev: szoveg, meret: szoveg, megj: szoveg,
    bal: z.array(LabSema).optional(), jobb: z.array(LabSema).optional(), usb_helye: usb.optional(), abra: szoveg.optional(),
  })),
});

export const ModulLabSema = z.strictObject({
  nev: szoveg,
  hova: szoveg,
  szerep: z.enum(["3V3", "5V", "GND", "sda", "scl", "rx", "tx", "d1", "d2", "d3", "adc", "clk", "mosi", "miso", "cs"]).nullable(),
  gpio_devkit: z.number().int().nullable(),
  kozbe: szoveg.optional(),
});

const kozos = {
  id, nev: szoveg, alcim: szoveg,
  meret: szoveg.nullable(), meret_forras: szoveg.nullable(),
  parameterek: z.array(z.strictObject({ nev: szoveg, ertek: szoveg })).min(1),
  mire_jo: z.array(szoveg).min(1), hogyan: z.array(szoveg), tippek: z.array(szoveg), figyelj: z.array(szoveg),
  kepek: z.array(KepSema),
  yaml: z.strictObject({ fajl: szoveg, ellenorizve: szoveg.nullable() }).nullable(),
  leiras: szoveg,
  forrasok: z.array(z.url()).min(1),
};
const csoport = z.enum(["erintos", "sima", "epapir"]);
const panelMezok = { ...kozos, chip: szoveg, labak: PanelLabakSema, ajanlott_labak: z.record(z.string(), gpio) };
const modulMezok = { ...kozos, yaml: z.strictObject({ fajl: szoveg, ellenorizve: szoveg.nullable(), esp8266: szoveg.optional() }).nullable(), labak: z.array(ModulLabSema).min(2), abra: szoveg, kell_hozza: szoveg.optional(), halozati_feszultseg: z.literal(true).optional() };

export const PanelSema = z.strictObject(panelMezok);
export const KijelzoSema = z.discriminatedUnion("tipus", [
  z.strictObject({ ...panelMezok, csoport, tipus: z.literal("panel") }),
  z.strictObject({ ...modulMezok, csoport, tipus: z.literal("modul") }),
]);
export const ErzekeloSema = z.strictObject({
  ...modulMezok, kategoria: szoveg, kiemelt: z.boolean(),
  jo_panelek: z.array(id), nem_jo_panelek: z.record(id, szoveg),
});
export const ParSema = z.strictObject({
  allapot: z.enum(["jo", "feltetellel", "nem"]),
  megjegyzes: z.string(),
  bekotes: z.array(z.strictObject({ modul: szoveg, panel: szoveg, gpio: gpio.nullable() })),
});

export const Fajlok = {
  panelek: z.array(PanelSema),
  kijelzok: z.strictObject({ csoportok: z.record(csoport, szoveg), eszkozok: z.array(KijelzoSema) }),
  erzekelok: z.strictObject({ kategoriak: z.record(szoveg, szoveg), eszkozok: z.array(ErzekeloSema) }),
  esp8266: z.array(PanelSema),
  kompatibilitas: z.record(id, z.record(id, ParSema)),
  kepek: z.record(z.string(), KepSema.omit({ fajl: true })),
};

export type Kep = z.infer<typeof KepSema>;
export type Lab = z.infer<typeof LabSema>;
export type PanelLabak = z.infer<typeof PanelLabakSema>;
export type ModulLab = z.infer<typeof ModulLabSema>;
export type Panel = z.infer<typeof PanelSema>;
export type Kijelzo = z.infer<typeof KijelzoSema>;
export type KijelzoPanel = Extract<Kijelzo, { tipus: "panel" }>;
export type KijelzoModul = Extract<Kijelzo, { tipus: "modul" }>;
export type Erzekelo = z.infer<typeof ErzekeloSema>;
export type Par = z.infer<typeof ParSema>;
export type Gpio = z.infer<typeof gpio>;
