/**
 * Edition 2 merge. Inputs: the author's hand-over (B201–B224, D001–D024, X001–X028, page map) and the
 * approved research catalogue (data/catalog/approved/*.json). Output: extra boards, the displays view,
 * brief modules (X and E series) and the page map. Pure and order independent: same inputs, same output.
 *
 * Rules carried over from the author's brief:
 *  - B/D/X codes are stable; slugs of the 19 edition 1 boards are never changed.
 *  - A B record without a verified schematic gets no wiring advice; "signals" are selected signals only.
 *  - touchTested is always false; displayProfile null means "no profile identified".
 *  - Unknown values stay null; nothing missing is turned into a claim.
 */
import type { Board, Display, DisplayKind, DisplaySpec, Integration, L10n, Module, Source, Taxonomy } from "../types";
import {
  CatalogBoardZ, ComponentZ, ExtensionZ, PanelZ, XItemZ,
  type CatalogBoard, type Component, type Extension, type Panel, type XItem,
} from "./schemas2";
import { ImportError } from "./catalog";
import { z } from "zod";

export interface Ed2Raw {
  extension: unknown;
  pdfPages: Record<string, number>;
  approved: { boards: unknown[]; panels: unknown[]; components: unknown[]; xitems: unknown[] };
  /** files present in public/figures/ed2 */
  illustrations: string[];
}

export interface Ed2Report {
  merged: string[]; // "code ← research id" and duplicate merges
  incomplete: string[]; // records that stay catalogue references (no research record yet)
  excluded: string[]; // duplicates or values dropped, with the reason
}

export interface Ed2Result {
  boards: Board[];
  displays: Display[];
  modules: Module[];
  pages: Record<string, number>;
  report: Ed2Report;
}

function parse<T>(schema: z.ZodType<T>, data: unknown, where: string): T {
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new ImportError(r.error.issues.slice(0, 6).map((i) => `${where}${i.path.length ? "." + i.path.join(".") : ""}: ${i.message}`).join("\n"));
  }
  return r.data;
}

const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/** "XIAO ESP32-S3 Plus" → "xiaoesp32s3plus"; used only to find duplicates */
export const normName = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
export const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const famId = (s: string) => s.toLowerCase().replace(/\s+/g, "");

const STD_LIMITS: L10n = {
  en: "Catalogue reference from the publication: not tested by the atlas. No wiring advice without a verified schematic of this exact revision. A 5 V supply does not make the GPIO 5 V tolerant.",
  hu: "A kiadvány katalógus-hivatkozása, az atlasz nem tesztelte. Az adott revízió igazolt kapcsolási rajza nélkül nincs bekötési javaslat. Az 5 V-os táp nem jelenti, hogy a GPIO 5 V-tűrő.",
};

/** D codes: what the hand-over device actually is (fixed by the publication pages 67–74). */
const D_KIND: Record<string, DisplayKind> = {
  D001: "expansion-display", D002: "expansion-display", D003: "expansion-display",
  D017: "bare-display", D018: "bare-display", D024: "bare-display",
  D021: "epaper-panel", D022: "uart-hmi", D023: "uart-hmi",
};
/** SoC family of the complete D controllers (for a sheet when no research record exists yet). */
const D_FAMILY: Record<string, string> = {
  D004: "esp32-p4", D005: "esp32-s3", D006: "esp32-s3", D007: "esp32-s3", D008: "esp32-s3", D009: "esp32-s3", D010: "esp32-s3",
  D011: "esp32-s3", D012: "esp32-s3", D013: "esp32-s3", D014: "esp32-s3", D015: "esp32-p4", D016: "esp32-p4", D019: "esp32-s3", D020: "esp32-s3",
};
const XIAO_SKUS: { id: string; name: string; family: string | null; host: L10n }[] = [
  {
    id: "xiao-esp32s3-plus",
    name: "XIAO ESP32-S3 Plus",
    family: "esp32-s3",
    host: {
      en: "SKU for the XIAO ESP32-S3 Plus. Seeed D-pin names (D0, D1…) are not GPIO numbers: look up the GPIO of every D pin on the host's pin table.",
      hu: "A XIAO ESP32-S3 Plus változat. A Seeed D-lábnevei (D0, D1…) nem GPIO-számok: minden D-láb GPIO-ját a gazdapanel lábtáblázatából keresd ki.",
    },
  },
  {
    id: "xiao-nrf52840-plus",
    name: "XIAO nRF52840 Plus",
    family: null,
    host: {
      en: "SKU for the XIAO nRF52840 Plus. The nRF52840 is not an ESP32, so it is outside the ESPHome ESP32 path of this atlas.",
      hu: "A XIAO nRF52840 Plus változat. Az nRF52840 nem ESP32, ezért kívül esik az atlasz ESPHome–ESP32 útján.",
    },
  },
];
const X_BOARD_FAMILY: Record<string, string> = { X019: "esp32-s3", X020: "esp32-c5", X021: "esp32-s3", X022: "esp32-s3", X023: "esp32-p4" };

function srcOf(s: CatalogBoard["src"][number]): Source {
  return { u: s.u, t: s.t, st: s.st === "pub" ? "publication" : s.st, ...(s.d ? { d: s.d } : {}), ...(s.f?.length ? { f: s.f } : {}) };
}

function boardFromResearch(r: CatalogBoard): Board {
  const b: Board = {
    id: r.id,
    name: r.name,
    family: r.family,
    origin: "research",
    form: r.form,
    ...(r.usb ? { usb: r.usb } : {}),
    ...(r.flashMB != null ? { flash: `${r.flashMB} MB` } : {}),
    ...(r.psramMB === 0 ? { psram: false } : r.psramMB != null ? { psram: `${r.psramMB} MB` } : r.psramPresent ? { psram: true } : {}),
    radios: r.radios,
    status: r.status,
    esphome: r.esphome,
    text: { summary: r.text.summary, limits: r.text.limits },
    src: r.src.map(srcOf),
    vendor: r.vendor,
    depth: "catalog",
    module: r.module,
    coprocessor: r.coprocessor,
    flashMB: r.flashMB,
    psramMB: r.psramMB,
    usbConnector: r.usbConnector,
    ethernet: r.ethernet,
    battery: r.battery ? { charger: r.battery.charger, connector: r.battery.connector ?? null, ...(r.battery.notes ? { notes: r.battery.notes } : {}) } : r.battery,
    display: r.display,
    camera: r.camera,
    audio: r.audio,
    sd: r.sd,
    ioExpander: r.ioExpander,
    rs485: r.rs485,
    can: r.can,
    lora: r.lora,
    gpioFree: r.gpioFree,
    dimsMm: r.dimsMm,
    power: r.power,
    links: r.links,
    photo: r.photo,
    mech: r.mech ?? null,
  };
  if (r.code) b.code = r.code;
  return b;
}

/** Counts known (non-null) fields: the richer duplicate wins. */
const richness = (r: CatalogBoard) => Object.values(r).filter((v) => v !== null && v !== undefined).length + r.src.length;

/** "5″ IPS • 1280×720 • C6" → display spec */
function specDisplay(spec: string): DisplaySpec | null {
  const inch = spec.match(/(\d+(?:[.,]\d+)?)\s*(?:″|"|-inch|in\b)/);
  const px = spec.match(/(\d{2,4})\s*[×x]\s*(\d{2,4})/);
  if (!inch && !px) return null;
  const tech = spec.match(/\b(IPS|TFT|AMOLED|OLED|e-Paper|E-Ink|LCD)\b/i);
  return {
    inch: inch ? parseFloat(inch[1].replace(",", ".")) : null,
    px: px ? [Number(px[1]), Number(px[2])] : null,
    tech: tech ? tech[1] : null,
    iface: null,
    touch: null,
    touchIc: null,
  };
}

const RATIOS: [string, number][] = [["1:1", 1], ["4:3", 4 / 3], ["3:2", 1.5], ["16:10", 1.6], ["5:3", 5 / 3], ["16:9", 16 / 9], ["2:1", 2], ["32:9", 32 / 9]];
export function aspectOf(px: [number, number] | null): string | null {
  if (!px) return null;
  const r = Math.max(px[0], px[1]) / Math.min(px[0], px[1]);
  let best: [string, number] | null = null;
  for (const [k, v] of RATIOS) if (Math.abs(v - r) / v < 0.025 && (!best || Math.abs(v - r) < Math.abs(best[1] - r))) best = [k, v];
  return best ? best[0] : `${r.toFixed(2)}:1`;
}

function networkOf(b: Board): string[] {
  const n = new Set<string>();
  for (const r of b.radios ?? []) {
    if (r.startsWith("wifi")) n.add("wifi");
    if (r === "ble" || r === "bt-classic") n.add("ble");
    if (r === "802154") n.add("802154");
  }
  if (b.ethernet) n.add("ethernet");
  return [...n].sort();
}

function displayFromBoard(b: Board, d: Extension["displays"][number] | null, pages: Record<string, number>, ill: Set<string>): Display {
  const spec: DisplaySpec = (b.display || null) ?? (d ? { inch: d.inch, px: d.pixels, tech: null, iface: d.interface, touch: null, touchIc: null } : { inch: null, px: null, tech: null, iface: null, touch: null, touchIc: null });
  const code = d?.id ?? b.code ?? null;
  const px = spec.px ?? d?.pixels ?? null;
  return {
    id: b.id,
    code,
    name: b.name,
    vendor: b.vendor ?? null,
    kind: "complete",
    board: b.id,
    family: b.family,
    psramMB: b.psramMB ?? null,
    inch: spec.inch ?? d?.inch ?? null,
    px,
    tech: spec.tech,
    iface: spec.iface ?? d?.interface ?? null,
    touch: spec.touch,
    touchIc: spec.touchIc,
    driverIc: spec.driverIc ?? null,
    round: !!px && px[0] === px[1] && /round|dial|kerek/i.test(b.name + " " + b.text.summary.en),
    aspect: aspectOf(px),
    buttons: null,
    encoder: /dial|encoder|knob/i.test(b.name) ? true : null,
    sd: b.sd ?? null,
    network: networkOf(b),
    poe: b.ethernet ? b.ethernet.poe : b.ethernet === false ? false : null,
    displayProfile: d?.displayProfile ?? null,
    profileReference: d?.profileReference ?? null,
    touchTested: false,
    hostRequired: null,
    esphome: d?.displayProfile ? { platform: null, model: d.displayProfile, st: "ds" } : null,
    outlineMm: d?.outline_mm ?? b.dimsMm ?? null,
    mech: b.mech ?? null,
    text: { summary: b.text.summary, limits: b.text.limits },
    note: d?.note ?? b.note ?? null,
    links: b.links ?? {},
    page: code ? pages[code] ?? null : null,
    illustration: code && ill.has(`${code}.svg`) ? `/figures/ed2/${code}.svg` : null,
    src: b.src,
  };
}

function displayFromPanel(p: Panel, d: Extension["displays"][number] | null, pages: Record<string, number>, ill: Set<string>): Display {
  const code = p.code ?? null;
  return {
    id: p.id,
    code,
    name: p.name,
    vendor: p.vendor,
    kind: p.kind,
    board: null,
    family: null,
    psramMB: null,
    inch: p.inch,
    px: p.px,
    tech: p.tech,
    iface: p.iface,
    touch: p.touch,
    touchIc: p.touchIc,
    driverIc: p.driverIc,
    round: !!p.px && p.px[0] === p.px[1] && /round|kerek/i.test(p.name + " " + p.text.summary.en),
    aspect: aspectOf(p.px),
    buttons: p.buttons == null ? null : p.buttons !== false && p.buttons !== 0,
    encoder: null,
    sd: p.sd ?? null,
    network: [],
    poe: null,
    displayProfile: d?.displayProfile ?? (p.esphome?.model ?? null),
    profileReference: d?.profileReference ?? null,
    touchTested: false,
    hostRequired: p.hostRequired,
    esphome: p.esphome,
    outlineMm: d?.outline_mm ?? p.mech?.bodyMm ?? null,
    mech: p.mech,
    text: p.text,
    note: d?.note ?? null,
    links: p.links,
    page: code ? pages[code] ?? null : null,
    illustration: code && ill.has(`${code}.svg`) ? `/figures/ed2/${code}.svg` : null,
    src: p.src.map(srcOf),
  };
}

/** A D record that has no research record yet: shown from the publication data only. */
function displayFromHandover(d: Extension["displays"][number], kind: DisplayKind, pages: Record<string, number>, ill: Set<string>): Display {
  const px = d.pixels;
  const tech = d.name.match(/\b(IPS|AMOLED|OLED|e-Paper)\b/i);
  return {
    id: slug(d.name),
    code: d.id,
    name: d.name,
    vendor: d.name.split(" ")[0] || null,
    kind,
    board: null,
    family: null,
    psramMB: null,
    inch: d.inch,
    px,
    tech: tech ? tech[1] : kind === "epaper-panel" ? "e-Paper" : null,
    iface: d.interface,
    touch: /touch/i.test(d.name) ? "yes" : null,
    touchIc: null,
    driverIc: d.interface.match(/\b(ST7789|JD9853A|RM67162|ILI9341)\b/)?.[1] ?? null,
    round: false,
    aspect: aspectOf(px),
    buttons: null,
    encoder: null,
    sd: null,
    network: [],
    poe: null,
    displayProfile: d.displayProfile,
    profileReference: d.profileReference,
    touchTested: false,
    hostRequired:
      kind === "bare-display"
        ? { en: "Needs a host with a MIPI-DSI port (ESP32-P4).", hu: "MIPI-DSI-porttal rendelkező gazdát igényel (ESP32-P4)." }
        : kind === "uart-hmi"
          ? { en: "Any ESP32 with a free UART drives it; the screen logic runs on the panel itself.", hu: "Bármely ESP32 vezérli egy szabad UART-on; a képernyő logikája magán a panelen fut." }
          : kind === "expansion-display"
            ? { en: "Plugs onto a XIAO host board.", hu: "XIAO gazdapanelre dugható." }
            : kind === "epaper-panel"
              ? { en: "Needs an ESP32 host and a driver board (SPI).", hu: "ESP32 gazdát és meghajtópanelt igényel (SPI)." }
              : null,
    esphome: d.displayProfile ? { platform: null, model: d.displayProfile, st: "ds" } : null,
    outlineMm: d.outline_mm,
    mech: null,
    text: { summary: d.note, limits: null },
    note: d.note,
    links: { product: d.source },
    page: pages[d.id] ?? null,
    illustration: ill.has(`${d.id}.svg`) ? `/figures/ed2/${d.id}.svg` : null,
    src: [{ u: d.source, t: `${d.name} – source`, st: "publication" }],
  };
}

const NONE_INTEGRATION: Integration = { esphome: null, zha: null, z2m: null, mqtt: null, matter: null, homekit: null, vendorApp: null };

function briefModule(
  base: { id: string; name: string; chip: string | null; category: string; q: string[]; bus: string[]; addresses: string[]; supply: { min: number; max: number } | null },
  tax: Taxonomy,
  report: Ed2Report,
): Pick<Module, "id" | "name" | "names" | "category" | "bus" | "q" | "addresses" | "supply" | "supplyState" | "chip"> {
  const q = base.q.filter((k) => tax.quantities[k]);
  const bus = base.bus.filter((k) => tax.buses[k]);
  const dropped = [...base.q.filter((k) => !tax.quantities[k]), ...base.bus.filter((k) => !tax.buses[k])];
  if (dropped.length) report.excluded.push(`${base.id}: values outside the taxonomy dropped (${dropped.join(", ")})`);
  const category = tax.categories[base.category] ? base.category : "display-audio-other";
  return {
    id: base.id,
    name: base.name,
    names: { en: base.name, hu: base.name },
    category,
    bus,
    q,
    chip: base.chip,
    addresses: base.addresses.map((a, i) => ({ v: a, all: [a.toLowerCase()], default: i === 0 })),
    supply: base.supply ? { ...base.supply, st: "ds" } : null,
    supplyState: base.supply ? "known" : "unknown",
  };
}

function moduleShell(): Omit<Module, "id" | "name" | "names" | "category" | "bus" | "q" | "addresses" | "supply" | "supplyState" | "chip" | "text" | "kind" | "sources" | "esphome"> {
  return {
    origin: "research",
    page: null,
    fig: null,
    wiring: { status: "needs-check", refBoard: "esp32-devkitc-v4", pins: [] },
    aliases: [],
    roles: [],
    rooms: [],
    tasks: [],
    tech: [],
    logic: "unknown",
    params: [],
    difficulty: 2,
    variants: [],
    relations: [],
    troubleshooting: [],
    fixes: [],
    openQuestions: [],
    certainty: "needs-check",
    depth: "brief",
  };
}

const X_KIND: Record<XItem["kind"], string> = { component: "component", soc: "soc", "ha-device": "ha-device", "nfc-tag": "accessory", "zigbee-coordinator": "ha-device" };

function moduleFromX(x: XItem, ext: Extension["devices"][number] | undefined, tax: Taxonomy, pages: Record<string, number>, report: Ed2Report, ill: Set<string>): Module {
  const b = briefModule({ ...x }, tax, report);
  const m: Module = {
    ...moduleShell(),
    ...b,
    page: pages[x.id] ?? null,
    kind: X_KIND[x.kind],
    logic: x.logic === "3.3" ? "3.3" : x.logic === "5" ? "5" : "unknown",
    ...(x.logic === "3.3-5" ? { logicNote: { en: "Works with 3.3 V and 5 V logic according to the datasheet.", hu: "Az adatlap szerint 3,3 V-os és 5 V-os logikával is működik." } } : {}),
    text: { description: x.text.summary, application: x.text.haExample, caution: x.text.limits },
    esphome: x.esphome
      ? { platforms: [x.esphome.platform], support: x.esphome.status === "deprecated" ? "deprecated" : "official" }
      : { platforms: [], support: "none" },
    ...(x.esphome ? { esphomeDoc: x.esphome.doc } : {}),
    integration: { ...x.integration, notes: x.integration.notes ?? undefined },
    haExample: x.text.haExample,
    check: x.text.check,
    related: x.related,
    relations: x.related.map((id) => ({ t: "alternative" as const, id })),
    sources: [...(ext ? [{ u: ext.source, t: `${x.name} – publication source`, st: "publication" as const }] : []), ...x.src.map(srcOf)],
    openQuestions: [],
    ...(ill.has(`${x.id}.svg`) ? { drawing: `/figures/ed2/${x.id}.svg` } : {}),
  };
  if (!m.integration?.notes) delete m.integration!.notes;
  return m;
}

function moduleFromHandoverX(e: Extension["devices"][number], tax: Taxonomy, pages: Record<string, number>, report: Ed2Report): Module {
  report.incomplete.push(`${e.id} ${e.name}: research sheet only, no verified record yet`);
  const bus = /I²C/.test(e.interface) ? ["i2c"] : /UART/.test(e.interface) ? ["uart"] : /ADC/.test(e.interface) ? ["adc"] : /GPIO|PWM/.test(e.interface) ? ["gpio"] : [];
  return {
    ...moduleShell(),
    ...briefModule({ id: e.id, name: e.name, chip: e.name, category: "display-audio-other", q: [], bus, addresses: [], supply: null }, tax, report),
    page: pages[e.id] ?? null,
    kind: e.category === "ha" ? "ha-device" : "component",
    text: {
      description: e.note,
      application: { en: "See the publication sheet; details not yet verified.", hu: "Lásd a kiadvány adatlapját; a részletek még nincsenek igazolva." },
      caution: { en: "Short research sheet: supply, logic level and wiring are not verified.", hu: "Rövid kutatási lap: a táp, a logikai szint és a bekötés nincs igazolva." },
    },
    esphome: { platforms: [], support: "none" },
    integration: NONE_INTEGRATION,
    sources: [{ u: e.source, t: `${e.name} – publication source`, st: "publication" }],
  };
}

function moduleFromComponent(c: Component, tax: Taxonomy, report: Ed2Report): Module {
  return {
    ...moduleShell(),
    ...briefModule(c, tax, report),
    kind: "component",
    text: {
      description: c.text.summary,
      application: c.text.use,
      caution: {
        en: "Brief catalogue entry from the ESPHome documentation: check supply, logic level and wiring in the datasheet before use.",
        hu: "Rövid katalógusbejegyzés az ESPHome-dokumentációból: használat előtt az adatlapból ellenőrizd a tápot, a logikai szintet és a bekötést.",
      },
    },
    esphome: { platforms: [c.esphome.platform], support: c.esphome.status === "deprecated" ? "deprecated" : "official" },
    esphomeDoc: c.esphome.doc,
    integration: { ...NONE_INTEGRATION, esphome: true },
    sources: c.src.map(srcOf),
  };
}

export function buildEdition2(raw: Ed2Raw, ctx: { boards: Board[]; modules: Module[]; taxonomy: Taxonomy }): Ed2Result {
  const report: Ed2Report = { merged: [], incomplete: [], excluded: [] };
  const ext = parse(ExtensionZ, raw.extension, "edition2/extension.json");
  const pages: Record<string, number> = {};
  for (const k of Object.keys(raw.pdfPages).sort()) pages[k] = raw.pdfPages[k];
  const ill = new Set(raw.illustrations);
  const tax = ctx.taxonomy;

  /* ---- research boards: validate, then dedupe by code and by normalised name ---- */
  const research = raw.approved.boards.map((b, i) => parse(CatalogBoardZ, b, `approved.boards[${i}]`));
  const existingIds = new Set(ctx.boards.map((b) => b.id));
  const existingNames = new Map(ctx.boards.map((b) => [normName(b.name), b.id]));
  const keep = new Map<string, CatalogBoard>(); // key: code or normalised name
  for (const r of [...research].sort(byId)) {
    if (existingIds.has(r.id) || existingNames.has(normName(r.name))) {
      report.excluded.push(`${r.id}: already an edition 1 board (${existingNames.get(normName(r.name)) ?? r.id}); slug kept`);
      continue;
    }
    const key = r.code ?? `n:${normName(r.name)}`;
    const nameKey = `n:${normName(r.name)}`;
    const prev = keep.get(key) ?? keep.get(nameKey);
    if (prev) {
      const win = richness(r) > richness(prev) ? r : prev;
      const lose = win === r ? prev : r;
      report.merged.push(`${lose.id} → ${win.id} (duplicate ${r.code ?? r.name})`);
      keep.delete(prev.code ?? `n:${normName(prev.name)}`);
      keep.delete(`n:${normName(prev.name)}`);
      keep.set(key, { ...win, code: win.code ?? lose.code });
      if (key !== nameKey) keep.set(nameKey, keep.get(key)!);
      continue;
    }
    keep.set(key, r);
    if (key !== nameKey) keep.set(nameKey, r);
  }
  const researchBoards = [...new Set(keep.values())];
  const byCode = new Map(researchBoards.filter((r) => r.code).map((r) => [r.code!, r]));
  const used = new Set<CatalogBoard>();
  const boards: Board[] = [];

  /* ---- B201–B224: catalogue references of the publication, enriched by research when available ---- */
  for (const e of ext.boardsExtra) {
    const r = byCode.get(e.id);
    const id = r?.id ?? slug(new URL(e.source).pathname.split("/").filter(Boolean).pop() ?? e.name);
    let b: Board;
    if (r) {
      used.add(r);
      b = boardFromResearch(r);
      report.merged.push(`${e.id} ← ${r.id}`);
    } else {
      report.incomplete.push(`${e.id} ${e.name}: catalogue reference only (no verified manufacturer record)`);
      b = {
        id,
        name: e.name,
        family: famId(e.family),
        origin: "research",
        form: "module-board",
        esphome: null,
        text: { summary: e.note, limits: STD_LIMITS },
        src: [],
        depth: "sheet",
        display: specDisplay(e.spec),
      };
    }
    if (!b.display) {
      const d = specDisplay(e.spec);
      if (d) b.display = d;
    }
    b.code = e.id;
    b.vendor ??= e.name.split(" ")[0];
    b.depth = r ? "catalog" : "sheet";
    b.page = pages[e.id];
    b.signals = e.signals;
    b.note = e.note;
    b.tested = e.tested;
    b.illustration = e.illustration && ill.has(e.illustration.replace(/^images\//, "")) ? `/figures/ed2/${e.illustration.replace(/^images\//, "")}` : null;
    b.espboards = { page: e.source, pinout: e.pinout, photoPage: e.image ? e.source : null };
    b.src = [{ u: e.source, t: `ESPBoards – ${e.name} (catalogue reference)`, st: "publication" }, ...b.src];
    b.text = { ...b.text, example: e.note };
    boards.push(b);
  }

  /* ---- complete D controllers become boards too (same id in both views) ---- */
  const dBoards = new Map<string, Board>();
  for (const d of ext.displays) {
    if (D_KIND[d.id]) continue;
    const r = byCode.get(d.id);
    let b: Board;
    if (r) {
      used.add(r);
      b = boardFromResearch(r);
      report.merged.push(`${d.id} ← ${r.id}`);
    } else {
      report.incomplete.push(`${d.id} ${d.name}: publication data only`);
      b = {
        id: slug(d.name),
        name: d.name,
        family: D_FAMILY[d.id] ?? "esp32-s3",
        origin: "research",
        form: "display-board",
        esphome: null,
        text: { summary: d.note, limits: STD_LIMITS },
        src: [{ u: d.source, t: `${d.name} – source`, st: "publication" }],
        depth: "sheet",
        display: { inch: d.inch, px: d.pixels, tech: null, iface: d.interface, touch: /touch/i.test(d.name) ? "yes" : null, touchIc: null },
      };
    }
    b.code = d.id;
    b.vendor ??= d.name.split(" ")[0];
    b.page = pages[d.id];
    b.illustration = ill.has(`${d.id}.svg`) ? `/figures/ed2/${d.id}.svg` : null;
    b.note = d.note;
    if (!b.dimsMm && d.outline_mm) b.dimsMm = d.outline_mm;
    boards.push(b);
    dBoards.set(d.id, b);
  }

  /* ---- X019–X023 boards ---- */
  for (const x of ext.devices.filter((d) => d.category === "board")) {
    const r = byCode.get(x.id);
    let b: Board;
    if (r) {
      used.add(r);
      b = boardFromResearch(r);
      report.merged.push(`${x.id} ← ${r.id}`);
    } else {
      report.incomplete.push(`${x.id} ${x.name}: research sheet only`);
      b = {
        id: slug(x.name),
        name: x.name,
        family: X_BOARD_FAMILY[x.id] ?? "esp32",
        origin: "research",
        form: "devkit",
        esphome: null,
        text: { summary: x.note, limits: STD_LIMITS },
        src: [{ u: x.source, t: `${x.name} – source`, st: "publication" }],
        depth: "sheet",
      };
    }
    b.code = x.id;
    b.vendor ??= /^ESP32/.test(x.name) ? "Espressif" : x.name.split(" ")[0];
    b.page = pages[x.id];
    b.note = x.note;
    boards.push(b);
  }

  /* ---- every other approved research board ---- */
  for (const r of researchBoards) {
    if (used.has(r)) continue;
    if (r.code && !ext.boardsExtra.find((e) => e.id === r.code) && !ext.displays.find((e) => e.id === r.code) && !ext.devices.find((e) => e.id === r.code)) {
      report.excluded.push(`${r.id}: unknown publication code ${r.code} removed`);
    }
    boards.push(boardFromResearch({ ...r, code: null }));
  }
  boards.sort(byId);
  const seen = new Set<string>(existingIds);
  for (const b of boards) {
    if (seen.has(b.id)) throw new ImportError(`edition 2: duplicate board id ${b.id}`);
    seen.add(b.id);
  }

  /* ---- displays view ---- */
  const panels = raw.approved.panels.map((p, i) => parse(PanelZ, p, `approved.panels[${i}]`));
  const displays: Display[] = [];
  const dById = new Map(ext.displays.map((d) => [d.id, d]));
  for (const d of ext.displays) {
    const kind = D_KIND[d.id];
    if (!kind) {
      displays.push(displayFromBoard(dBoards.get(d.id)!, d, pages, ill));
      continue;
    }
    const ps = panels.filter((p) => p.code === d.id);
    if (ps.length) for (const p of ps) displays.push(displayFromPanel(p, d, pages, ill));
    else if (kind === "expansion-display") {
      // D001–D003: one publication code, two host SKUs (the brief: split by SKU, keep the D code)
      report.incomplete.push(`${d.id} ${d.name}: publication data only, split into 2 SKUs`);
      const base = displayFromHandover(d, kind, pages, ill);
      for (const sku of XIAO_SKUS) {
        displays.push({
          ...base,
          id: `${base.id}-${sku.id}`,
          name: `${d.name} · ${sku.name}`,
          family: sku.family,
          hostRequired: sku.host,
        });
      }
    } else {
      report.incomplete.push(`${d.id} ${d.name}: publication data only (no research record)`);
      displays.push(displayFromHandover(d, kind, pages, ill));
    }
  }
  for (const p of panels) if (!p.code || !dById.has(p.code)) displays.push(displayFromPanel({ ...p, code: p.code && dById.has(p.code) ? p.code : null }, null, pages, ill));
  for (const b of boards) {
    if (dBoards.has(b.code ?? "")) continue;
    if (b.display && (b.display.inch || b.display.px)) displays.push(displayFromBoard(b, null, pages, ill));
  }
  displays.sort(byId);
  const dSeen = new Set<string>();
  for (const d of displays) {
    if (dSeen.has(d.id)) throw new ImportError(`edition 2: duplicate display id ${d.id}`);
    dSeen.add(d.id);
  }

  /* ---- brief modules: X components / HA devices, then ESPHome components ---- */
  const modules: Module[] = [];
  const xi = new Map(raw.approved.xitems.map((x, i) => parse(XItemZ, x, `approved.xitems[${i}]`)).map((x) => [x.id, x]));
  for (const e of ext.devices) {
    if (e.category === "board") continue;
    const x = xi.get(e.id);
    modules.push(x ? moduleFromX(x, e, tax, pages, report, ill) : moduleFromHandoverX(e, tax, pages, report));
  }
  const known = new Set<string>();
  for (const m of [...ctx.modules, ...modules]) {
    known.add(normName(m.name));
    if (m.chip) known.add(normName(m.chip));
    for (const a of m.aliases) known.add(normName(a));
  }
  for (const c of raw.approved.components.map((x, i) => parse(ComponentZ, x, `approved.components[${i}]`)).sort(byId)) {
    const keys = [c.name, c.chip ?? "", ...c.name.split(/\s*\/\s*/)].filter(Boolean).map(normName);
    const hit = keys.find((k) => known.has(k));
    if (hit) {
      report.excluded.push(`${c.id} ${c.name}: already in the atlas (${hit})`);
      continue;
    }
    modules.push(moduleFromComponent(c, tax, report));
    keys.forEach((k) => known.add(k));
  }
  modules.sort(byId);

  return { boards, displays, modules, pages, report };
}
