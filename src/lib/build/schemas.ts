/** Zod schemas for every input file. A failing schema stops the import with the file and path. */
import { z } from "zod";

export const L10nZ = z.object({ en: z.string().min(1), hu: z.string().min(1) });
const status = z.enum(["ver", "pub", "ds", "unknown", "na", "unsupported"]);

export const SourceRecordZ = z.object({
  id: z.string().regex(/^M\d{3}$/),
  name: z.string().min(1),
  category: z.string().min(1),
  bus: z.string().min(1),
  address: z.string().nullable(),
  board: z.string().min(1),
  wiring: z.array(z.object({ board_pin: z.string().min(1), module_pin: z.string().min(1), condition: z.string() })).min(1),
  description: z.string(),
  application: z.string(),
  caution: z.string(),
  source: z.string().url(),
  page: z.number().int().positive(),
});
export type SourceRecord = z.infer<typeof SourceRecordZ>;

export const ParamZ = z.object({
  k: z.string(),
  v: z.union([z.number(), z.tuple([z.number(), z.number()]), z.string(), z.boolean(), z.null()]),
  st: status,
  c: L10nZ.optional(),
});
const AddrZ = z.object({ v: z.string().regex(/^0x[0-9A-Fa-f]{2}([–-]0x[0-9A-Fa-f]{2})?$/), c: L10nZ.optional() });
const RelZ = z.object({
  t: z.enum(["alternative", "often-confused", "successor", "successor-of", "address-conflict", "complements", "carrier-of"]),
  id: z.string().optional(),
  chip: z.string().optional(),
  n: L10nZ.optional(),
});
const VarZ = z.object({ id: z.string(), name: z.string(), p: z.array(ParamZ).optional(), q: z.array(z.string()).optional(), n: L10nZ.optional() });
const TsZ = z.object({ s: L10nZ, f: L10nZ });
const EsZ = z.object({ p: z.array(z.string()), s: z.enum(["official", "generic", "deprecated", "none"]), ver: z.boolean().optional(), n: L10nZ.optional() });
const SupZ = z.tuple([z.number(), z.number(), status]).nullable();
const FixZ = z.object({ field: z.string(), kind: z.string().optional(), orig: z.string(), now: L10nZ, why: L10nZ, src: z.string().optional() });
const SrcZ = z.object({ u: z.string().url(), t: z.string(), st: status, d: z.string().optional(), f: z.array(z.string()).optional() });

const common = {
  k: z.string(),
  chip: z.string().nullable().optional(),
  al: z.array(z.string()).default([]),
  q: z.array(z.string()).default([]),
  roles: z.array(z.string()).default([]),
  rooms: z.array(z.string()).default([]),
  tasks: z.array(z.string()).default([]),
  tech: z.array(z.string()).default([]),
  sup: SupZ.optional(),
  logic: z.enum(["3.3", "5", "unknown"]),
  logicNote: L10nZ.optional(),
  addr: z.array(AddrZ).optional(),
  p: z.array(ParamZ).default([]),
  es: EsZ,
  diff: z.number().int().min(1).max(3),
  other: L10nZ.optional(),
  needs: L10nZ.optional(),
  var: z.array(VarZ).optional(),
  rel: z.array(RelZ).default([]),
  ts: z.array(TsZ).optional(),
  openq: L10nZ.optional(),
};

export const EnrichmentZ = z.object({
  ...common,
  carrierName: z.string().optional(),
  fix: z.array(FixZ).optional(),
  resolves: z.string().optional(),
}).strict();
export type Enrichment = z.infer<typeof EnrichmentZ>;

export const ResearchZ = z.object({
  ...common,
  id: z.string().regex(/^R\d{3}$/),
  name: z.string(),
  names: L10nZ,
  cat: z.string(),
  bus: z.array(z.string()).min(1),
  wiring: z.object({
    status: z.enum(["typical", "needs-check"]),
    pins: z.array(z.object({ b: z.string(), m: z.string(), c: L10nZ.optional() })).optional(),
    note: L10nZ.optional(),
    reason: L10nZ.optional(),
  }).refine((w) => (w.status === "typical" ? (w.pins?.length ?? 0) > 0 : !!w.reason), { message: "typical wiring needs pins; needs-check needs a reason" }),
  text: z.object({ description: L10nZ, application: L10nZ, caution: L10nZ }),
  src: z.array(SrcZ).min(1),
}).strict();
export type Research = z.infer<typeof ResearchZ>;

const PinTupleZ = z.tuple([z.number(), z.string(), z.number().nullable(), z.enum(["P", "G", "I", "IO", "NC"]), z.string(), z.array(z.string())]);
export const PinoutZ = z.object({
  board: z.string(),
  title: z.string(),
  source: z.string().url(),
  checked: z.string(),
  interactive: z.boolean().optional(),
  usb: z.array(z.object({ label: L10nZ, x: z.number() })),
  buttons: z.array(z.object({ label: z.string(), side: z.enum(["left", "right"]) })),
  headers: z.object({ left: z.object({ name: z.string(), pins: z.array(PinTupleZ) }), right: z.object({ name: z.string(), pins: z.array(PinTupleZ) }) }),
  flagSources: z.record(z.string(), z.string()),
  defaults: z.object({
    i2c: z.array(z.object({ sda: z.number(), scl: z.number() })),
    uart: z.array(z.object({ rx: z.number(), tx: z.number() })),
    spi: z.object({ clk: z.number(), miso: z.number(), mosi: z.number(), cs: z.number().optional() }),
  }),
  resources: z.object({ i2cBuses: z.number(), uartFree: z.number(), adcWifiSafe: z.string(), i2s: z.number() }),
  note: L10nZ.optional(),
});

export const BoardsFileZ = z.object({
  families: z.array(z.object({ id: z.string(), name: z.string(), cpu: z.string(), mhz: z.number(), radios: z.array(z.string()), use: L10nZ, esphome: z.string(), page: z.number() })),
  radios: z.record(z.string(), L10nZ),
  boards: z.array(z.object({
    id: z.string(), name: z.string(), family: z.string(), origin: z.enum(["publication", "research"]), page: z.number().optional(), reference: z.boolean().optional(),
    form: z.string(), pinout: z.string().optional(), pins: z.number().optional(), usb: z.string().optional(), flash: z.string().optional(),
    psram: z.union([z.string(), z.boolean()]).optional(), radios: z.array(z.string()).optional(), status: z.string().optional(),
    esphome: z.object({ board: z.string(), variant: z.string(), st: z.string() }),
    keyPins: z.array(z.tuple([z.string(), z.number()])).optional(),
    text: z.object({ summary: L10nZ, example: L10nZ.optional(), limits: L10nZ }),
    src: z.array(SrcZ.extend({ st: z.union([status, z.literal("publication")]) })),
  }).strict()),
});

export const TasksFileZ = z.object({
  tasks: z.array(z.object({
    id: z.string(), project: z.string().optional(), title: L10nZ, strong: z.array(z.string()), keywords: z.array(z.string()),
    need: z.array(z.string()), prefer: z.record(z.string(), z.number()), penalty: z.array(z.string()).optional(), boost: z.array(z.string()).optional(),
    boards: z.array(z.string()).optional(), why: L10nZ, limits: L10nZ, min: z.number().optional(),
  }).strict()),
});

const L10nList = z.object({ en: z.array(z.string()), hu: z.array(z.string()) });
export const ProjectsFileZ = z.object({
  projects: z.array(z.object({
    id: z.string().regex(/^P\d{2}$/), task: z.string(), yaml: z.string(), difficulty: z.number(), pages: z.array(z.number()),
    title: L10nZ, goal: L10nZ, modules: z.array(z.object({ id: z.string(), qty: z.number(), optional: z.boolean().optional() })),
    bom: z.array(L10nZ), wiring: z.array(z.tuple([z.string(), z.string(), z.string()])), wiringNote: L10nZ.optional(),
    entities: z.array(z.string()), ha: z.object({ steps: L10nList, automation: z.string() }), checks: L10nList,
    faults: z.array(TsZ), placement: L10nZ, enclosure: L10nZ, safety: L10nZ.optional(),
  }).strict()),
});

export const SynonymsZ = z.object({
  intents: z.array(z.object({ id: z.string(), set: z.record(z.string(), z.array(z.string())), en: z.array(z.string()), hu: z.array(z.string()), note: L10nZ.optional() })),
  groups: z.array(z.object({ en: z.array(z.string()), hu: z.array(z.string()) })),
  stop: z.object({ en: z.array(z.string()), hu: z.array(z.string()) }),
});

export const CorrectionsZ = z.object({
  items: z.array(z.object({ id: z.string(), scope: z.string(), field: z.string(), kind: z.enum(["correction", "clarification", "addition"]), orig: z.string(), now: L10nZ, why: L10nZ, src: z.string().optional() })),
  openQuestions: z.array(z.object({ scope: z.string(), q: L10nZ })),
});

export const ValidationFileZ = z.object({
  esphome: z.string(),
  date: z.string(),
  method: z.string(),
  results: z.array(z.object({ id: z.string(), kind: z.string(), page: z.number().nullable(), ok: z.boolean(), log: z.string() })),
});
