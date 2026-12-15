/** Types of the generated catalog (src/generated/catalog.json). Produced by scripts/import.ts. */

export type Lang = "en" | "hu";
export const LANGS: Lang[] = ["en", "hu"];
export type L10n = { en: string; hu: string };

/** Certainty of a single value. ver = fetched and checked; pub = as stated in the atlas; ds = typical datasheet value not re-checked. */
export type ValueStatus = "ver" | "pub" | "ds" | "unknown" | "na" | "unsupported";

export type ParamValue = number | [number, number] | string | boolean | null;
export interface Param {
  k: string;
  v: ParamValue;
  st: ValueStatus;
  c?: L10n;
}

export interface AddressOption {
  v: string; // "0x76" or a range "0x41–0x43"
  c?: L10n;
  /** expanded list of single addresses, lower case, for matching */
  all: string[];
  default: boolean;
}

export interface WiringPin {
  board: string; // board-side label on the reference board: "3V3", "GND", "5V", "GPIO21"
  module: L10n; // module pin label (localised junction labels)
  cond?: L10n;
}

export interface Wiring {
  status: "publication" | "typical" | "needs-check";
  refBoard: string; // board id
  pins: WiringPin[];
  note?: L10n;
  reason?: L10n;
}

export interface Relation {
  t: "alternative" | "often-confused" | "successor" | "successor-of" | "address-conflict" | "complements" | "carrier-of";
  id?: string;
  chip?: string;
  n?: L10n;
}

export interface Variant {
  id: string;
  name: string;
  p?: Param[];
  q?: string[];
  n?: L10n;
}

export interface Source {
  u: string;
  t: string;
  st: ValueStatus | "publication";
  d?: string;
  f?: string[];
}

export interface Fix {
  field: string;
  orig: string;
  now: L10n;
  why: L10n;
  src?: string;
}

export interface Module {
  id: string;
  origin: "publication" | "research";
  name: string;
  names: L10n;
  page: number | null; // publication page (same in EN and HU PDFs); null for research records
  fig: number | null; // figure index from the publication page (figures/<lang>/figNNN.webp)
  category: string;
  original?: { en: Record<string, unknown>; hu: Record<string, unknown> }; // untouched source records (publication only)
  bus: string[];
  addresses: AddressOption[];
  wiring: Wiring;
  text: { description: L10n; application: L10n; caution: L10n };
  kind: string;
  chip: string | null;
  carrierName?: string;
  aliases: string[];
  q: string[];
  roles: string[];
  rooms: string[];
  tasks: string[];
  tech: string[];
  supply: { min: number; max: number; st: ValueStatus } | null;
  /** known = supply range given; na = passive part, no supply; unknown = not verified (never treated as 0 V) */
  supplyState: "known" | "na" | "unknown";
  logic: "3.3" | "5" | "unknown";
  logicNote?: L10n;
  params: Param[];
  esphome: { platforms: string[]; support: string; verified?: boolean; note?: L10n };
  difficulty: number;
  other?: L10n;
  needs?: L10n;
  variants: Variant[];
  relations: Relation[];
  troubleshooting: { s: L10n; f: L10n }[];
  fixes: Fix[];
  openQuestions: L10n[];
  resolves?: string;
  sources: Source[];
  certainty: "verified" | "publication" | "needs-check";
}

export type PinTuple = [number, string, number | null, "P" | "G" | "I" | "IO" | "NC", string, string[]];

export interface Pinout {
  board: string;
  title: string;
  source: string;
  checked: string;
  interactive?: boolean;
  usb: { label: L10n; x: number }[];
  buttons: { label: string; side: "left" | "right" }[];
  headers: { left: { name: string; pins: PinTuple[] }; right: { name: string; pins: PinTuple[] } };
  flagSources: Record<string, string>;
  defaults: {
    i2c: { sda: number; scl: number }[];
    uart: { rx: number; tx: number }[];
    spi: { clk: number; miso: number; mosi: number; cs?: number };
  };
  resources: { i2cBuses: number; uartFree: number; adcWifiSafe: string; i2s: number };
  note?: L10n;
}

export interface Family {
  id: string;
  name: string;
  cpu: string;
  mhz: number;
  radios: string[];
  use: L10n;
  esphome: string;
  page: number;
}

export interface Board {
  id: string;
  name: string;
  family: string;
  origin: "publication" | "research";
  page?: number;
  reference?: boolean;
  form: string;
  pinout?: string;
  pins?: number;
  usb?: string;
  flash?: string;
  psram?: string | boolean;
  radios?: string[];
  status?: string;
  esphome: { board: string; variant: string; st: string };
  keyPins?: [string, number][];
  text: { summary: L10n; example?: L10n; limits: L10n };
  src: Source[];
}

export interface Task {
  id: string;
  project?: string;
  title: L10n;
  strong: string[];
  keywords: string[];
  need: string[];
  prefer: Record<string, number>;
  penalty?: string[];
  boost?: string[];
  boards?: string[];
  why: L10n;
  limits: L10n;
  min?: number;
}

export interface Project {
  id: string;
  task: string;
  yaml: string; // file name
  yamlText: string;
  difficulty: number;
  pages: number[];
  title: L10n;
  goal: L10n;
  modules: { id: string; qty: number; optional?: boolean }[];
  bom: L10n[];
  wiring: [string, string, string][];
  wiringNote?: L10n;
  entities: string[];
  ha: { steps: { en: string[]; hu: string[] }; automation: string };
  checks: { en: string[]; hu: string[] };
  faults: { s: L10n; f: L10n }[];
  placement: L10n;
  enclosure: L10n;
  safety?: L10n;
  validation: ExampleValidation | null;
}

export interface ExampleValidation {
  status: "snippet" | "validated" | "compiled" | "hardware-tested";
  esphome: string;
  date: string;
  method: string;
  ok: boolean;
}

export interface Example {
  id: string; // pub-p54 or P01
  kind: "publication" | "project";
  page: number | null;
  title: L10n;
  intro: L10n;
  yaml: string; // snippet (publication) or full file (project)
  needsBase: boolean;
  setup: L10n;
  verify: L10n;
  modules: string[];
  links: { text: string; url: string }[];
  validation: ExampleValidation | null;
}

export interface Block {
  type: string;
  [k: string]: unknown;
}
export interface Section {
  heading: string | null;
  blocks: Block[];
}
export interface Page {
  page: number;
  title: string;
  sections: Section[];
}

export interface Figure {
  img: number;
  page: number;
  file: string;
  w: number;
  h: number;
  en_w: number;
  en_h: number;
}

export interface Taxonomy {
  categories: Record<string, L10n & { original?: L10n }>;
  buses: Record<string, L10n & { original?: string[] }>;
  quantities: Record<string, L10n>;
  roles: Record<string, L10n>;
  kinds: Record<string, L10n>;
  rooms: Record<string, L10n>;
  tasks: Record<string, L10n>;
  technologies: Record<string, L10n>;
  esphomeSupport: Record<string, L10n>;
  certainty: Record<string, L10n>;
  difficulty: Record<string, L10n>;
  origin: Record<string, L10n>;
}

export interface ParamDef {
  en: string;
  hu: string;
  unit?: string;
  better?: "lower" | "higher";
}

export interface Synonyms {
  intents: { id: string; set: Record<string, string[]>; en: string[]; hu: string[]; note?: L10n }[];
  groups: { en: string[]; hu: string[] }[];
  stop: { en: string[]; hu: string[] };
}

export interface Correction {
  id: string;
  scope: string; // record id, board id, page
  field: string;
  orig: string;
  now: L10n;
  why: L10n;
  src?: string;
  kind: "correction" | "clarification" | "addition";
}

export interface Catalog {
  meta: {
    dataVersion: string;
    generated: string; // deterministic: max source date
    esphomePinned: string;
    counts: Record<string, number>;
    sourceHashes: Record<string, string>;
  };
  modules: Module[];
  boards: Board[];
  families: Family[];
  radios: Record<string, L10n>;
  pinouts: Record<string, Pinout>;
  tasks: Task[];
  projects: Project[];
  examples: Example[];
  taxonomy: Taxonomy;
  params: { statuses: Record<string, L10n>; keys: Record<string, ParamDef> };
  synonyms: Synonyms;
  corrections: Correction[];
  openQuestions: { scope: string; q: L10n }[];
}
