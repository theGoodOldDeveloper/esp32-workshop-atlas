/** Schemas of the edition 2 hand-over and of the approved research catalogue (data/catalog/*.json). */
import { z } from "zod";

const L10nZ = z.object({ en: z.string().min(1), hu: z.string().min(1) });
const L10nOpt = L10nZ.nullable().optional();
const num = z.number().finite();
const triple = z.array(num.nullable()).min(2).max(3);
const FAMILIES = ["esp8266", "esp32", "esp32-s2", "esp32-s3", "esp32-c2", "esp32-c3", "esp32-c5", "esp32-c6", "esp32-c61", "esp32-h2", "esp32-p4"] as const;
export const FamilyIdZ = z.enum(FAMILIES);
export const RADIO_IDS = ["wifi4", "wifi6", "wifi-5ghz", "bt-classic", "ble", "802154"] as const;

export const CatSrcZ = z.object({
  u: z.string().url(),
  t: z.string().min(1),
  st: z.enum(["ver", "ds", "community", "pub"]),
  d: z.string().optional(),
  rev: z.string().nullable().optional(),
  f: z.array(z.string()).optional(),
});

export const LinksZ = z.object({
  product: z.string().url().nullable().optional(),
  docs: z.string().url().nullable().optional(),
  schematic: z.string().url().nullable().optional(),
  pinoutImage: z.string().url().nullable().optional(),
  cad: z.string().url().nullable().optional(),
});

export const PhotoZ = z.object({
  url: z.string().min(1),
  license: z.string().min(1),
  author: z.string().min(1),
  page: z.string().url(),
  view: z.enum(["front", "back", "angle"]).optional(),
});

export const MechZ = z.object({
  bodyMm: triple.nullable(),
  activeMm: triple.nullable(),
  glassMm: triple.nullable(),
  holes: z.array(z.object({ x: num, y: num, d: num })),
  drawing: z.string().url().nullable(),
});

export const DisplaySpecZ = z.object({
  inch: num.nullable(),
  px: z.tuple([num, num]).nullable(),
  tech: z.string().nullable(),
  iface: z.string().nullable(),
  touch: z.string().nullable(),
  touchIc: z.string().nullable(),
  driverIc: z.string().nullable().optional(),
});

/** One approved research board (written by `npm run intake -- --approve`). */
export const CatalogBoardZ = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  code: z.string().regex(/^[BDX]\d{3}$/).nullable(),
  name: z.string().min(1),
  vendor: z.string().min(1),
  family: FamilyIdZ,
  coprocessor: z.object({ chip: z.string(), role: L10nZ }).nullable(),
  module: z.string().nullable(),
  form: z.string(),
  status: z.enum(["active", "discontinued", "nrnd"]),
  flashMB: num.nullable(),
  psramMB: num.nullable(),
  radios: z.array(z.enum(RADIO_IDS)),
  usb: z.enum(["usb-uart", "native", "usb-uart+native"]).nullable(),
  usbConnector: z.string().nullable(),
  ethernet: z.union([z.literal(false), z.null(), z.object({ phy: z.string().nullable(), poe: z.boolean().nullable() })]),
  battery: z.union([z.literal(false), z.null(), z.object({ charger: z.boolean().nullable(), connector: z.string().nullable().optional(), notes: L10nOpt })]),
  display: z.union([z.literal(false), z.null(), DisplaySpecZ]),
  camera: z.union([z.string(), z.literal(false), z.null()]),
  audio: z.union([z.literal(false), z.null(), z.object({ mic: z.string().nullable().optional(), codec: z.string().nullable().optional(), speaker: z.union([z.boolean(), z.string()]).nullable().optional() })]),
  sd: z.boolean().nullable(),
  ioExpander: z.string().nullable(),
  rs485: z.boolean().nullable(),
  can: z.boolean().nullable(),
  lora: z.union([z.string(), z.literal(false), z.null()]),
  gpioFree: num.nullable(),
  dimsMm: triple.nullable(),
  power: L10nZ.nullable(),
  esphome: z.object({ board: z.string().nullable(), variant: z.string(), st: z.enum(["ver", "ds"]) }).nullable(),
  psramPresent: z.boolean().optional(),
  text: z.object({ summary: L10nZ, limits: L10nZ }),
  links: LinksZ,
  photo: PhotoZ.nullable(),
  mech: MechZ.nullable().optional(),
  src: z.array(CatSrcZ).min(1),
});
export type CatalogBoard = z.infer<typeof CatalogBoardZ>;

export const PanelZ = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  code: z.string().regex(/^D\d{3}$/).nullable(),
  name: z.string().min(1),
  vendor: z.string().min(1),
  kind: z.enum(["bare-display", "expansion-display", "uart-hmi", "epaper-panel"]),
  inch: num.nullable(),
  px: z.tuple([num, num]).nullable(),
  tech: z.string().nullable(),
  iface: z.string().nullable(),
  driverIc: z.string().nullable(),
  touch: z.string().nullable(),
  touchIc: z.string().nullable(),
  sd: z.boolean().nullable().optional(),
  buttons: z.union([z.boolean(), num, z.string()]).nullable().optional(),
  hostRequired: L10nZ.nullable(),
  mech: MechZ.nullable(),
  esphome: z.object({ platform: z.string().nullable(), model: z.string().nullable(), st: z.enum(["ver", "ds"]) }).nullable(),
  text: z.object({ summary: L10nZ, limits: L10nZ.nullable() }),
  links: LinksZ,
  src: z.array(CatSrcZ).min(1),
});
export type Panel = z.infer<typeof PanelZ>;

export const ComponentZ = z.object({
  id: z.string().regex(/^E\d{3}$/),
  name: z.string().min(1),
  chip: z.string().nullable(),
  vendor: z.string().nullable(),
  category: z.string(),
  q: z.array(z.string()),
  bus: z.array(z.string()),
  addresses: z.array(z.string()),
  supply: z.object({ min: num, max: num }).nullable(),
  esphome: z.object({ platform: z.string(), domain: z.string(), doc: z.string().url(), status: z.enum(["active", "deprecated"]) }),
  text: z.object({ summary: L10nZ, use: L10nZ }),
  src: z.array(CatSrcZ).min(1),
});
export type Component = z.infer<typeof ComponentZ>;

export const IntegrationZ = z.object({
  esphome: z.boolean().nullable(),
  zha: z.boolean().nullable(),
  z2m: z.boolean().nullable(),
  mqtt: z.boolean().nullable(),
  matter: z.boolean().nullable(),
  homekit: z.boolean().nullable(),
  vendorApp: z.string().nullable(),
  notes: L10nOpt,
});

export const XItemZ = z.object({
  id: z.string().regex(/^X\d{3}$/),
  name: z.string(),
  chip: z.string().nullable(),
  vendor: z.string().nullable(),
  kind: z.enum(["component", "soc", "ha-device", "nfc-tag", "zigbee-coordinator"]),
  category: z.string(),
  q: z.array(z.string()),
  bus: z.array(z.string()),
  addresses: z.array(z.string()),
  supply: z.object({ min: num, max: num }).nullable(),
  logic: z.enum(["3.3", "5", "3.3-5"]).nullable(),
  esphome: z.object({ platform: z.string(), doc: z.string().url(), status: z.enum(["active", "deprecated"]) }).nullable(),
  integration: IntegrationZ,
  text: z.object({ summary: L10nZ, haExample: L10nZ, limits: L10nZ, check: L10nZ }),
  related: z.array(z.string()),
  src: z.array(CatSrcZ).min(1),
});
export type XItem = z.infer<typeof XItemZ>;

/* ---- the author's hand-over (data/edition2) ---- */
export const ExtBoardZ = z.object({
  id: z.string().regex(/^B2\d{2}$/),
  name: z.string(),
  family: z.string(),
  spec: z.string(),
  signals: z.array(z.object({ role: z.string(), gpio: z.number() })),
  note: L10nZ,
  source: z.string().url(),
  image: z.string().url().nullable(),
  pinout: z.string().url().nullable(),
  illustration: z.string().nullable(),
  status: z.string(),
  tested: z.boolean(),
});
export const ExtDisplayZ = z.object({
  id: z.string().regex(/^D\d{3}$/),
  name: z.string(),
  inch: num,
  pixels: z.tuple([num, num]),
  interface: z.string(),
  displayProfile: z.string().nullable(),
  touchTested: z.literal(false),
  outline_mm: triple.nullable(),
  cutout_mm: triple.nullable(),
  source: z.string().url(),
  profileReference: z.string().url().nullable(),
  note: L10nZ,
  illustration: z.string().nullable(),
});
export const ExtDeviceZ = z.object({
  id: z.string().regex(/^X\d{3}$/),
  name: z.string(),
  interface: z.string(),
  category: z.string(),
  source: z.string().url(),
  note: L10nZ,
  discovery: z.string().url().optional(),
});
export const ExtensionZ = z.object({
  version: z.string(),
  catalog: z.string(),
  boardsExtra: z.array(ExtBoardZ),
  displays: z.array(ExtDisplayZ),
  devices: z.array(ExtDeviceZ),
});
export type Extension = z.infer<typeof ExtensionZ>;

export const AnswerZ = z.object({
  id: z.string().regex(/^A\d+$/),
  task: z.string().nullable(),
  yaml: z.string(),
  q: L10nZ,
  keys: z.object({ en: z.array(z.string()).min(1), hu: z.array(z.string()).min(1) }),
  why: L10nZ,
  picks: z.array(z.object({ type: z.enum(["board", "display", "module", "project"]), id: z.string(), role: L10nZ })).min(1),
  accessories: z.object({ en: z.array(z.string()), hu: z.array(z.string()) }),
  wiring: z.object({ en: z.array(z.string()), hu: z.array(z.string()) }),
  limits: L10nZ,
  check: L10nZ,
});
export const AnswersFileZ = z.object({ answers: z.array(AnswerZ) });
