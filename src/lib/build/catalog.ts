/**
 * Pure catalog builder. Input order never matters: every list is keyed and sorted by its stable id,
 * so importing twice (or in a different order) yields byte-identical output.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import type {
  Answer, AddressOption, Board, Catalog, Correction, Display, Example, ExampleValidation, Family, L10n, Module, Page, Pinout, Project, Source, Task, Taxonomy, WiringPin,
} from "../types";
import {
  BoardsFileZ, CorrectionsZ, EnrichmentZ, PinoutZ, ProjectsFileZ, ResearchZ, SourceRecordZ, SynonymsZ, TasksFileZ, ValidationFileZ,
  type Enrichment, type Research, type SourceRecord,
} from "./schemas";
import { buildEdition2, type Ed2Raw } from "./edition2";
import { AnswersFileZ } from "./schemas2";

export const REFERENCE_BOARD = "esp32-devkitc-v4";
export const ESPHOME_PINNED = "2026.11.3";
export const DATA_DATE = "2026-12-16";

export interface RawInputs {
  sourceEn: unknown[];
  sourceHu: unknown[];
  enrichment: Record<string, unknown>[]; // several overlay files
  research: unknown[][];
  taxonomy: Taxonomy;
  params: Catalog["params"];
  boards: unknown;
  pinouts: Record<string, unknown>;
  tasks: unknown;
  projects: unknown;
  projectYaml: Record<string, string>;
  synonyms: unknown;
  corrections: unknown;
  validation: unknown | null;
  chapters: { en: Page[]; hu: Page[] };
  ed2?: Ed2Raw | null;
  answers?: unknown;
  answerYaml?: Record<string, string>;
  sourceHashes: Record<string, string>;
}

export class ImportError extends Error {}

function parse<T>(schema: z.ZodType<T>, data: unknown, where: string): T {
  const r = schema.safeParse(data);
  if (!r.success) {
    const issues = r.error.issues.slice(0, 8).map((i) => `${where}${i.path.length ? "." + i.path.join(".") : ""}: ${i.message}`);
    throw new ImportError(issues.join("\n"));
  }
  return r.data;
}

const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** "0x41–0x43" → ["0x41","0x42","0x43"] */
export function expandAddress(v: string): string[] {
  const m = v.match(/^0x([0-9a-f]{2})(?:[–-]0x([0-9a-f]{2}))?$/i);
  if (!m) return [v.toLowerCase()];
  const a = parseInt(m[1], 16);
  const b = m[2] ? parseInt(m[2], 16) : a;
  const out: string[] = [];
  for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.push("0x" + i.toString(16).padStart(2, "0"));
  return out;
}

function sourceTitle(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "esphome.io") return `ESPHome – ${parts.slice(1).join("/") || parts.join("/")}`;
    return `${host} – ${parts.slice(-1)[0] ?? ""}`.replace(/ – $/, "");
  } catch {
    return url;
  }
}

function mapKey(map: Record<string, { original?: unknown }>, value: string, where: string): string {
  for (const [key, def] of Object.entries(map)) {
    const o = def.original;
    if (Array.isArray(o) && o.includes(value)) return key;
    if (o && typeof o === "object" && !Array.isArray(o)) {
      const oo = o as Record<string, string>;
      if (oo.en === value || oo.hu === value) return key;
    }
  }
  throw new ImportError(`${where}: no taxonomy key for original value "${value}"`);
}

function findFigure(pages: Page[], page: number, id: string): number | null {
  const pg = pages.find((p) => p.page === page);
  const sec = pg?.sections.find((s) => (s.heading ?? "").startsWith(`${id} · `));
  const fig = sec?.blocks.find((b) => b.type === "figure");
  return fig ? (fig.img as number) : null;
}

function certainty(m: Pick<Module, "origin" | "wiring" | "logic" | "supplyState">): Module["certainty"] {
  if (m.wiring.status === "needs-check" || m.logic === "unknown" || m.supplyState === "unknown") return "needs-check";
  return m.origin === "publication" ? "publication" : "verified";
}

function buildPublicationModule(en: SourceRecord, hu: SourceRecord, e: Enrichment, tax: Taxonomy, chaptersEn: Page[]): Module {
  const where = `module ${en.id}`;
  if (en.wiring.length !== hu.wiring.length) throw new ImportError(`${where}: EN and HU wiring have different lengths`);
  const pins: WiringPin[] = en.wiring.map((w, i) => {
    const h = hu.wiring[i];
    if (h.board_pin !== w.board_pin) throw new ImportError(`${where}: wiring[${i}].board_pin differs (EN ${w.board_pin}, HU ${h.board_pin})`);
    const pin: WiringPin = { board: w.board_pin, module: { en: w.module_pin, hu: h.module_pin } };
    if (w.condition || h.condition) pin.cond = { en: w.condition || h.condition, hu: h.condition || w.condition };
    return pin;
  });
  const srcAddr = en.address?.toLowerCase() ?? null;
  const addresses: AddressOption[] = (e.addr ?? (en.address ? [{ v: en.address }] : [])).map((a, i) => ({
    v: a.v,
    ...(a.c ? { c: a.c } : {}),
    all: expandAddress(a.v),
    default: srcAddr ? a.v.toLowerCase() === srcAddr : i === 0,
  }));
  const supplyState: Module["supplyState"] = e.sup ? "known" : e.logic === "unknown" ? "unknown" : "na";
  const m: Module = {
    id: en.id,
    origin: "publication",
    name: en.name,
    names: { en: en.name, hu: hu.name },
    page: en.page,
    fig: findFigure(chaptersEn, en.page, en.id),
    category: mapKey(tax.categories, en.category, `${where}.category`),
    original: { en: en as unknown as Record<string, unknown>, hu: hu as unknown as Record<string, unknown> },
    bus: [mapKey(tax.buses, en.bus, `${where}.bus`)],
    addresses,
    wiring: { status: "publication", refBoard: REFERENCE_BOARD, pins },
    text: {
      description: { en: en.description, hu: hu.description },
      application: { en: en.application, hu: hu.application },
      caution: { en: en.caution, hu: hu.caution },
    },
    kind: e.k,
    chip: e.chip ?? null,
    ...(e.carrierName ? { carrierName: e.carrierName } : {}),
    aliases: e.al,
    q: e.q,
    roles: e.roles,
    rooms: e.rooms,
    tasks: e.tasks,
    tech: e.tech,
    supply: e.sup ? { min: e.sup[0], max: e.sup[1], st: e.sup[2] } : null,
    supplyState,
    logic: e.logic,
    ...(e.logicNote ? { logicNote: e.logicNote } : {}),
    params: e.p,
    esphome: { platforms: e.es.p, support: e.es.s, ...(e.es.ver ? { verified: true } : {}), ...(e.es.n ? { note: e.es.n } : {}) },
    difficulty: e.diff,
    ...(e.other ? { other: e.other } : {}),
    ...(e.needs ? { needs: e.needs } : {}),
    variants: e.var ?? [],
    relations: e.rel,
    troubleshooting: e.ts ?? [],
    fixes: (e.fix ?? []).map((f) => ({ field: f.field, orig: f.orig, now: f.now, why: f.why, ...(f.src ? { src: f.src } : {}) })),
    openQuestions: e.openq ? [e.openq] : [],
    ...(e.resolves ? { resolves: e.resolves } : {}),
    sources: [{ u: en.source, t: sourceTitle(en.source), st: "publication" }],
    certainty: "publication",
  };
  m.certainty = certainty(m);
  return m;
}

function buildResearchModule(r: Research): Module {
  const addresses: AddressOption[] = (r.addr ?? []).map((a, i) => ({ v: a.v, ...(a.c ? { c: a.c } : {}), all: expandAddress(a.v), default: i === 0 }));
  const pins: WiringPin[] = (r.wiring.pins ?? []).map((p) => ({ board: p.b, module: { en: p.m, hu: p.m }, ...(p.c ? { cond: p.c } : {}) }));
  const supplyState: Module["supplyState"] = r.sup ? "known" : "unknown";
  const m: Module = {
    id: r.id,
    origin: "research",
    name: r.name,
    names: r.names,
    page: null,
    fig: null,
    category: r.cat,
    bus: r.bus,
    addresses,
    wiring: {
      status: r.wiring.status,
      refBoard: REFERENCE_BOARD,
      pins: r.wiring.status === "needs-check" ? [] : pins,
      ...(r.wiring.note ? { note: r.wiring.note } : {}),
      ...(r.wiring.reason ? { reason: r.wiring.reason } : {}),
    },
    text: r.text,
    kind: r.k,
    chip: r.chip ?? null,
    aliases: r.al,
    q: r.q,
    roles: r.roles,
    rooms: r.rooms,
    tasks: r.tasks,
    tech: r.tech,
    supply: r.sup ? { min: r.sup[0], max: r.sup[1], st: r.sup[2] } : null,
    supplyState,
    logic: r.logic,
    ...(r.logicNote ? { logicNote: r.logicNote } : {}),
    params: r.p,
    esphome: { platforms: r.es.p, support: r.es.s, ...(r.es.ver ? { verified: true } : {}), ...(r.es.n ? { note: r.es.n } : {}) },
    difficulty: r.diff,
    ...(r.other ? { other: r.other } : {}),
    ...(r.needs ? { needs: r.needs } : {}),
    variants: r.var ?? [],
    relations: r.rel,
    troubleshooting: r.ts ?? [],
    fixes: [],
    openQuestions: r.openq ? [r.openq] : [],
    sources: r.src as Source[],
    certainty: "verified",
  };
  m.certainty = certainty(m);
  return m;
}

/** Which modules a publication example uses (pages 54–59). */
const PUB_EXAMPLE_MODULES: Record<number, string[]> = { 53: [], 54: ["M001", "M029"], 55: ["M007"], 56: ["M022"], 57: ["M020"], 58: ["M041"], 59: [] };

function pageText(p: Page | undefined, idx: number): string {
  const sec = p?.sections[idx];
  if (!sec) return "";
  return sec.blocks.filter((b) => b.type === "para").map((b) => String(b.text)).join(" ");
}

function buildExamples(ch: { en: Page[]; hu: Page[] }, validation: z.infer<typeof ValidationFileZ> | null, projects: Project[]): Example[] {
  const out: Example[] = [];
  const valOf = (id: string): ExampleValidation | null => {
    if (!validation) return null;
    const r = validation.results.find((x) => x.id === id);
    if (!r) return null;
    return { status: r.ok ? "validated" : "snippet", esphome: validation.esphome, date: validation.date, method: validation.method, ok: r.ok };
  };
  for (const page of Object.keys(PUB_EXAMPLE_MODULES).map(Number)) {
    const en = ch.en.find((p) => p.page === page);
    const hu = ch.hu.find((p) => p.page === page);
    if (!en || !hu) throw new ImportError(`example page ${page} missing`);
    const code = en.sections.flatMap((s) => s.blocks).find((b) => b.type === "code");
    if (!code) throw new ImportError(`example page ${page} has no code block`);
    const links = en.sections.flatMap((s) => s.blocks).filter((b) => b.type === "link").map((b) => ({ text: String(b.text), url: String(b.url) }));
    const id = `pub-p${page}`;
    let validationOut = valOf(id);
    if (page === 53 && validation) {
      const pubs = validation.results.filter((r) => r.kind === "publication");
      validationOut = { status: pubs.every((r) => r.ok) ? "validated" : "snippet", esphome: validation.esphome, date: validation.date, method: validation.method, ok: pubs.every((r) => r.ok) };
    }
    out.push({
      id,
      kind: "publication",
      page,
      title: { en: en.title, hu: hu.title },
      intro: { en: pageText(en, 0), hu: pageText(hu, 0) },
      yaml: String(code.text),
      needsBase: page !== 53,
      setup: { en: pageText(en, 1), hu: pageText(hu, 1) },
      verify: { en: pageText(en, 2), hu: pageText(hu, 2) },
      modules: PUB_EXAMPLE_MODULES[page],
      links,
      validation: validationOut,
    });
  }
  for (const p of projects) {
    out.push({
      id: p.id,
      kind: "project",
      page: null,
      title: p.title,
      intro: p.goal,
      yaml: p.yamlText,
      needsBase: false,
      setup: { en: p.ha.steps.en.join(" "), hu: p.ha.steps.hu.join(" ") },
      verify: { en: p.checks.en.join(" "), hu: p.checks.hu.join(" ") },
      modules: p.modules.map((m) => m.id),
      links: [],
      validation: p.validation,
    });
  }
  return out;
}

export function stableHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export let ed2Report: import("./edition2").Ed2Report | null = null;

export function buildCatalog(raw: RawInputs): Catalog {
  const tax = raw.taxonomy;
  const en = raw.sourceEn.map((r, i) => parse(SourceRecordZ, r, `ESP32-modules-EN.json[${i}]`)).sort(byId);
  const hu = raw.sourceHu.map((r, i) => parse(SourceRecordZ, r, `ESP32-modulok.json[${i}]`)).sort(byId);
  const dupe = (list: { id: string }[], name: string) => {
    const seen = new Set<string>();
    for (const r of list) {
      if (seen.has(r.id)) throw new ImportError(`${name}: duplicate id ${r.id}`);
      seen.add(r.id);
    }
  };
  dupe(en, "EN source");
  dupe(hu, "HU source");
  const huById = new Map(hu.map((r) => [r.id, r]));
  for (const r of en) if (!huById.has(r.id)) throw new ImportError(`${r.id}: missing from the HU source`);
  for (const r of hu) if (!en.find((x) => x.id === r.id)) throw new ImportError(`${r.id}: missing from the EN source`);

  const enrich = new Map<string, Enrichment>();
  for (const file of raw.enrichment) {
    for (const [k, v] of Object.entries(file)) {
      if (k.startsWith("$")) continue;
      if (enrich.has(k)) throw new ImportError(`enrichment: ${k} defined twice`);
      enrich.set(k, parse(EnrichmentZ, v, `enrichment.${k}`));
    }
  }
  const modules: Module[] = [];
  for (const r of en) {
    const e = enrich.get(r.id);
    if (!e) throw new ImportError(`${r.id}: no enrichment record`);
    modules.push(buildPublicationModule(r, huById.get(r.id)!, e, tax, raw.chapters.en));
  }
  for (const k of enrich.keys()) if (!en.find((r) => r.id === k)) throw new ImportError(`enrichment.${k}: no such source record`);
  const research = raw.research.flat().map((r, i) => parse(ResearchZ, r, `research[${i}]`)).sort(byId);
  for (const r of research) modules.push(buildResearchModule(r));
  modules.sort(byId);
  dupe(modules, "modules");

  const boardsFile = parse(BoardsFileZ, raw.boards, "boards.json");
  const pinouts: Record<string, Pinout> = {};
  for (const k of Object.keys(raw.pinouts).sort()) {
    if (k.startsWith("$")) continue;
    pinouts[k] = parse(PinoutZ, raw.pinouts[k], `pinouts.${k}`) as Pinout;
  }
  const boards = [...boardsFile.boards].sort(byId) as Board[];
  for (const b of boards) if (b.pinout && !pinouts[b.pinout]) throw new ImportError(`board ${b.id}: pinout ${b.pinout} missing`);
  const families = [...boardsFile.families].sort(byId) as Family[];

  /* ---- edition 2: extra boards, displays, brief modules, page map ---- */
  let displays: Display[] = [];
  let pages: Record<string, number> = {};
  if (raw.ed2) {
    const ed2 = buildEdition2(raw.ed2, { boards, modules, taxonomy: tax });
    boards.push(...ed2.boards);
    boards.sort(byId);
    modules.push(...ed2.modules);
    modules.sort(byId);
    dupe(modules, "modules");
    displays = ed2.displays;
    pages = ed2.pages;
    for (const m of modules) {
      if (m.page == null && pages[m.id] != null) m.page = pages[m.id];
      if (/^R\d{3}$/.test(m.id) && raw.ed2.illustrations.includes(`${m.id}.svg`)) m.drawing = `/figures/ed2/${m.id}.svg`;
    }
    ed2Report = ed2.report;
  }

  const tasks = parse(TasksFileZ, raw.tasks, "tasks.json").tasks.slice().sort(byId) as Task[];
  const validation = raw.validation ? parse(ValidationFileZ, raw.validation, "examples/validation.json") : null;
  const projects: Project[] = parse(ProjectsFileZ, raw.projects, "projects.json").projects.slice().sort(byId).map((p) => {
    const text = raw.projectYaml[p.yaml];
    if (text === undefined) throw new ImportError(`project ${p.id}: YAML file ${p.yaml} missing`);
    const r = validation?.results.find((x) => x.id === p.id);
    return {
      ...p,
      yamlText: text,
      validation: r && validation ? { status: r.ok ? "validated" : "snippet", esphome: validation.esphome, date: validation.date, method: validation.method, ok: r.ok } : null,
    } as Project;
  });
  const synonyms = parse(SynonymsZ, raw.synonyms, "synonyms.json");
  const corr = parse(CorrectionsZ, raw.corrections, "corrections.json");

  const corrections: Correction[] = [
    ...corr.items,
    ...modules.flatMap((m) => m.fixes.map((f, i) => ({ id: `C-${m.id}-${i + 1}`, scope: m.id, field: f.field, kind: "clarification" as const, orig: f.orig, now: f.now, why: f.why, ...(f.src ? { src: f.src } : {}) }))),
  ].sort(byId);
  const openQuestions = [
    ...corr.openQuestions,
    ...modules.flatMap((m) => m.openQuestions.map((q) => ({ scope: m.id, q }))),
  ].sort((a, b) => (a.scope < b.scope ? -1 : a.scope > b.scope ? 1 : 0));

  const examples = buildExamples(raw.chapters, validation, projects);

  const answers: Answer[] = raw.answers
    ? parse(AnswersFileZ, raw.answers, "answers.json").answers.map((a) => {
        const text = raw.answerYaml?.[a.yaml];
        if (text === undefined) throw new ImportError(`answer ${a.id}: YAML ${a.yaml} missing`);
        for (const p of a.picks) {
          const ok = p.type === "board" ? boards.some((b) => b.id === p.id) : p.type === "display" ? displays.some((d) => d.id === p.id) : p.type === "module" ? modules.some((m) => m.id === p.id) : projects.some((x) => x.id === p.id);
          if (!ok) throw new ImportError(`answer ${a.id}: ${p.type} ${p.id} does not exist`);
        }
        const r = validation?.results.find((x) => x.id === a.id);
        return { ...a, yamlText: text, validation: r && validation ? { status: r.ok ? "validated" : "snippet", esphome: validation.esphome, date: validation.date, method: validation.method, ok: r.ok } : null } as Answer;
      })
    : [];

  const counts = {
    modules: modules.length,
    publicationModules: modules.filter((m) => m.origin === "publication").length,
    researchModules: modules.filter((m) => m.origin === "research").length,
    boards: boards.length,
    researchBoards: boards.filter((b) => b.origin === "research").length,
    briefModules: modules.filter((m) => m.depth === "brief").length,
    displays: displays.length,
    pinouts: Object.keys(pinouts).length,
    families: families.length,
    tasks: tasks.length,
    projects: projects.length,
    examples: examples.length,
    corrections: corrections.length,
    openQuestions: openQuestions.length,
    answers: answers.length,
  };
  const body = {
    modules, boards, families, radios: boardsFile.radios, pinouts, tasks, projects, examples,
    taxonomy: tax, params: raw.params, synonyms, corrections, openQuestions, displays, pages, answers,
  };
  const hash = stableHash(body).slice(0, 10);
  return {
    meta: {
      dataVersion: `${DATA_DATE.replaceAll("-", ".")}-${hash}`,
      generated: DATA_DATE,
      esphomePinned: ESPHOME_PINNED,
      counts,
      sourceHashes: raw.sourceHashes,
    },
    ...body,
  } as Catalog;
}

/** Human-readable diff between two catalogs (by module id and changed top-level fields). */
export function diffCatalogs(prev: Catalog | null, next: Catalog): { added: string[]; removed: string[]; changed: { id: string; fields: string[] }[] } {
  const p = new Map((prev?.modules ?? []).map((m) => [m.id, m]));
  const n = new Map(next.modules.map((m) => [m.id, m]));
  const added = [...n.keys()].filter((k) => !p.has(k));
  const removed = [...p.keys()].filter((k) => !n.has(k));
  const changed: { id: string; fields: string[] }[] = [];
  for (const [id, m] of n) {
    const old = p.get(id);
    if (!old) continue;
    const fields = Object.keys(m).filter((k) => JSON.stringify((m as unknown as Record<string, unknown>)[k]) !== JSON.stringify((old as unknown as Record<string, unknown>)[k]));
    if (fields.length) changed.push({ id, fields });
  }
  return { added, removed, changed };
}

export type { L10n };
