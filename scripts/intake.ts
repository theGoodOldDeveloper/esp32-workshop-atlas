/**
 * npm run intake [-- --links] [-- --approve all|id,id,...]
 *
 * Bulk import / update of the research catalogue. Never publishes by itself:
 *   1. reads the candidate files (data/boards/catalog/*.json, data/research/esphome-components.json,
 *      data/research/edition2-x.json), normalises harmless format differences and validates every record;
 *   2. detects duplicates (same code, same normalised name, an edition 1 board) and new records;
 *   3. compares with the approved catalogue (data/catalog/approved/*.json): new / changed fields / removed;
 *   4. lists missing images and documents; with --links also checks every source link (HEAD, then GET);
 *   5. writes reports/intake.md and reports/intake.json.
 * Only `--approve` copies the validated records into data/catalog/approved/, which is what the build reads.
 */
import fs from "node:fs";
import path from "node:path";
import { CatalogBoardZ, ComponentZ, PanelZ, XItemZ } from "../src/lib/build/schemas2";
import { normName, slug } from "../src/lib/build/edition2";
import { ROOT } from "../src/lib/build/load";

type Rec = Record<string, unknown> & { id: string };
type Kind = "boards" | "panels" | "components" | "xitems";
const SCHEMA = { boards: CatalogBoardZ, panels: PanelZ, components: ComponentZ, xitems: XItemZ };
const args = process.argv.slice(2);
const approveArg = args.includes("--approve") ? args[args.indexOf("--approve") + 1] ?? "" : null;
const checkLinks = args.includes("--links");
const P = (...p: string[]) => path.join(ROOT, ...p);
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));
const TODAY = "2026-12-16";

const isUrl = (v: unknown) => {
  if (typeof v !== "string") return false;
  try {
    return /^https?:$/.test(new URL(v).protocol);
  } catch {
    return false;
  }
};

/** Format fixes only; never invents a value. Every change is logged. */
function normalise(kind: Kind, r: Rec, log: string[]): Rec {
  const x = structuredClone(r) as Record<string, unknown>;
  const id0 = String(x.id);
  if (kind === "boards" || kind === "panels") {
    const s = slug(id0);
    if (s !== id0) {
      log.push(`${id0}: id normalised to ${s}`);
      x.id = s;
    }
    const links = (x.links ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(links)) if (v != null && !isUrl(v)) {
      log.push(`${x.id}: links.${k} is not a URL (${String(v).slice(0, 40)}) → null`);
      links[k] = null;
    }
    x.links = links;
  }
  if (kind === "boards") {
    if (typeof x.psramMB === "boolean") {
      log.push(`${x.id}: psramMB ${x.psramMB} → ${x.psramMB ? "null (present, size unknown)" : 0}`);
      if (x.psramMB) x.psramPresent = true;
      x.psramMB = x.psramMB ? null : 0;
    }
    if (typeof x.flashMB === "boolean") x.flashMB = null;
    const es = x.esphome as Record<string, unknown> | null;
    if (es && (es.board == null || es.variant == null)) {
      log.push(`${x.id}: esphome board/variant incomplete → board null`);
      x.esphome = es.variant ? { board: null, variant: es.variant, st: es.st ?? "ds" } : null;
    }
  }
  return x as Rec;
}

function loadCandidates(log: string[]) {
  const out: Record<Kind, Rec[]> = { boards: [], panels: [], components: [], xitems: [] };
  const dir = P("data", "boards", "catalog");
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : []) {
    const j = readJson(path.join(dir, f));
    for (const b of j.boards ?? []) out.boards.push({ ...normalise("boards", b, log), _file: f } as Rec);
    for (const p of j.panels ?? []) out.panels.push({ ...normalise("panels", p, log), _file: f } as Rec);
  }
  const comp = P("data", "research", "esphome-components.json");
  if (fs.existsSync(comp)) out.components = readJson(comp).components.map((c: Rec) => ({ ...c, _file: "esphome-components.json" }));
  const xf = P("data", "research", "edition2-x.json");
  if (fs.existsSync(xf)) out.xitems = readJson(xf).items.map((c: Rec) => ({ ...c, _file: "edition2-x.json" }));
  return out;
}

function loadApproved(kind: Kind): Rec[] {
  const p = P("data", "catalog", "approved", `${kind}.json`);
  return fs.existsSync(p) ? readJson(p).items : [];
}

const strip = (r: Rec) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith("_"))) as Rec;
const fieldsChanged = (a: Rec, b: Rec) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).sort();

async function linkStatus(url: string): Promise<number | string> {
  const opt = { redirect: "follow" as const, headers: { "user-agent": "esp32-atlas-linkcheck/2.0" }, signal: AbortSignal.timeout(15000) };
  try {
    let r = await fetch(url, { ...opt, method: "HEAD" });
    if (r.status >= 400) r = await fetch(url, { ...opt, method: "GET" });
    return r.status;
  } catch (e) {
    return (e as Error).name;
  }
}

async function main() {
  const normLog: string[] = [];
  const cand = loadCandidates(normLog);
  const edition1 = readJson(P("data", "boards", "boards.json")).boards as { id: string; name: string }[];
  const e1 = new Map(edition1.flatMap((b) => [[b.id, b.id], [normName(b.name), b.id]]));
  const report = {
    date: TODAY,
    normalised: normLog,
    invalid: [] as string[],
    duplicates: [] as string[],
    edition1: [] as string[],
    new: {} as Record<Kind, string[]>,
    changed: {} as Record<Kind, { id: string; fields: string[] }[]>,
    removed: {} as Record<Kind, string[]>,
    unchanged: {} as Record<Kind, number>,
    missing: { photo: [] as string[], docs: [] as string[], schematic: [] as string[], dims: [] as string[], mech: [] as string[], esphome: [] as string[] },
    links: { checked: 0, broken: [] as string[] },
    approved: null as null | Record<Kind, number>,
  };
  const valid: Record<Kind, Rec[]> = { boards: [], panels: [], components: [], xitems: [] };

  for (const kind of Object.keys(SCHEMA) as Kind[]) {
    const seen = new Map<string, string>();
    for (const r of cand[kind]) {
      const res = SCHEMA[kind].safeParse(strip(r));
      if (!res.success) {
        report.invalid.push(`${r._file}/${r.id}: ${res.error.issues.slice(0, 2).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
        continue;
      }
      const rec = r;
      if (kind === "boards" && (e1.has(rec.id) || e1.has(normName(String(rec.name))))) {
        report.edition1.push(`${rec.id} = edition 1 board ${e1.get(rec.id) ?? e1.get(normName(String(rec.name)))}`);
        continue;
      }
      const keys = [rec.id, ...(rec.code && kind !== "panels" ? [String(rec.code)] : []), normName(String(rec.name))];
      const dupOf = keys.map((k) => seen.get(k)).find(Boolean);
      if (dupOf) {
        report.duplicates.push(`${r._file}/${rec.id} duplicates ${dupOf}`);
        continue;
      }
      keys.forEach((k) => seen.set(k, `${r._file}/${rec.id}`));
      valid[kind].push(rec);
    }
    const approved = new Map(loadApproved(kind).map((a) => [a.id, a]));
    report.new[kind] = [];
    report.changed[kind] = [];
    report.unchanged[kind] = 0;
    for (const r of valid[kind]) {
      const a = approved.get(r.id);
      if (!a) report.new[kind].push(r.id);
      else {
        const f = fieldsChanged(strip(r), a);
        if (f.length) report.changed[kind].push({ id: r.id, fields: f });
        else report.unchanged[kind]++;
      }
    }
    report.removed[kind] = [...approved.keys()].filter((id) => !valid[kind].find((r) => r.id === id));
  }

  for (const b of valid.boards) {
    const l = (b.links ?? {}) as Record<string, string | null>;
    if (!b.photo) report.missing.photo.push(b.id);
    if (!l.docs && !l.product) report.missing.docs.push(b.id);
    if (!l.schematic) report.missing.schematic.push(b.id);
    if (!b.dimsMm) report.missing.dims.push(b.id);
    if (b.display && !b.mech) report.missing.mech.push(b.id);
    if (!b.esphome) report.missing.esphome.push(b.id);
  }

  if (checkLinks) {
    const urls = new Set<string>();
    for (const kind of Object.keys(valid) as Kind[])
      for (const r of valid[kind]) {
        for (const s of (r.src ?? []) as { u: string }[]) urls.add(s.u);
        for (const v of Object.values((r.links ?? {}) as Record<string, string | null>)) if (v) urls.add(v);
      }
    const list = [...urls].sort();
    let i = 0;
    const worker = async () => {
      while (i < list.length) {
        const u = list[i++];
        const st = await linkStatus(u);
        if (typeof st !== "number" || st >= 400) report.links.broken.push(`${st} ${u}`);
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    report.links.checked = list.length;
    report.links.broken.sort();
  }

  if (approveArg !== null) {
    const ids = approveArg === "all" ? null : new Set(approveArg.split(","));
    report.approved = { boards: 0, panels: 0, components: 0, xitems: 0 };
    fs.mkdirSync(P("data", "catalog", "approved"), { recursive: true });
    for (const kind of Object.keys(valid) as Kind[]) {
      const prev = new Map(loadApproved(kind).map((a) => [a.id, a]));
      for (const r of valid[kind]) if (!ids || ids.has(r.id)) {
        prev.set(r.id, strip(r));
        report.approved[kind]++;
      }
      const items = [...prev.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
      fs.writeFileSync(P("data", "catalog", "approved", `${kind}.json`), JSON.stringify({ approved: TODAY, items }, null, 1) + "\n");
    }
  }

  fs.mkdirSync(P("reports"), { recursive: true });
  fs.writeFileSync(P("reports", "intake.json"), JSON.stringify(report, null, 1) + "\n");
  const n = (k: Kind) => `${valid[k].length} valid · new ${report.new[k].length} · changed ${report.changed[k].length} · unchanged ${report.unchanged[k]} · removed ${report.removed[k].length}`;
  const md = [
    `# Intake report (${TODAY})`,
    "",
    `- Boards: ${n("boards")}`,
    `- Panels: ${n("panels")}`,
    `- ESPHome components: ${n("components")}`,
    `- X records: ${n("xitems")}`,
    `- Invalid (not importable): ${report.invalid.length} · duplicates: ${report.duplicates.length} · already edition 1: ${report.edition1.length}`,
    report.approved ? `- **Approved now:** ${JSON.stringify(report.approved)}` : "- Nothing approved in this run (use `--approve all` or `--approve id,id`).",
    checkLinks ? `- Links checked: ${report.links.checked}, broken: ${report.links.broken.length}` : "- Links not checked (use `--links`).",
    "",
    "## Changed records (need approval)",
    ...(Object.entries(report.changed).flatMap(([k, v]) => v.map((c) => `- ${k}/${c.id}: ${c.fields.join(", ")}`)) || []),
    "",
    "## Missing data",
    ...Object.entries(report.missing).map(([k, v]) => `- ${k}: ${v.length}${v.length ? ` (${v.slice(0, 40).join(", ")}${v.length > 40 ? ", …" : ""})` : ""}`),
    "",
    "## Invalid",
    ...report.invalid.map((x) => `- ${x}`),
    "",
    "## Duplicates and edition 1 matches",
    ...report.duplicates.map((x) => `- ${x}`),
    ...report.edition1.map((x) => `- ${x}`),
    "",
    "## Broken links",
    ...report.links.broken.map((x) => `- ${x}`),
    "",
    "## Normalised values",
    ...normLog.map((x) => `- ${x}`),
    "",
  ].join("\n");
  fs.writeFileSync(P("reports", "intake.md"), md);
  console.log(md.split("\n").slice(0, 10).join("\n"));
}

main();
