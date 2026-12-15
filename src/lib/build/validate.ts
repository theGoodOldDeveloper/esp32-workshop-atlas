/**
 * Content validation of the merged catalog. Every finding names the record id and the field.
 * errors stop the build; warnings are reported.
 */
import { createHash } from "node:crypto";
import type { Catalog, L10n, Module } from "../types";

export interface Finding {
  level: "error" | "warning";
  id: string;
  field: string;
  message: string;
}

/** Numbers in a text, normalised (decimal comma → dot, thousands separators removed). */
export function numbersIn(text: string): string[] {
  const t = text
    .replace(/(\d)[   ](?=\d{3}(?!\d))/g, "$1")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/(?<![\p{L}\d])(\d)k(\d)(?![\p{L}\d])/gu, "$1.$2");
  const out: string[] = [];
  for (const m of t.matchAll(/(?<![\p{L}\d.,])(\d+(?:[.,]\d+)?)(?![\p{L}\d])/gu)) out.push(String(parseFloat(m[1].replace(",", "."))));
  return out.sort();
}

/** Voltages mentioned in a text: "3.3 V", "3,3 V", "5V", "3V3" → ["3.3","5"]. */
export function voltagesIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?<![\p{L}\d.,])(\d+(?:[.,]\d+)?)\s?(?:V|volt)(?![\p{L}\d])/giu)) out.add(String(parseFloat(m[1].replace(",", "."))));
  for (const m of text.matchAll(/(?<![\p{L}\d])(\d)V(\d)(?![\p{L}\d])/gu)) out.add(`${m[1]}.${m[2]}`);
  return [...out].sort();
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
export const textHash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 12);

function checkPair(f: Finding[], id: string, field: string, v: L10n | undefined, required: boolean) {
  if (!v) {
    if (required) f.push({ level: "error", id, field, message: "missing in both languages" });
    return;
  }
  if (!v.en?.trim()) f.push({ level: "error", id, field: `${field}.en`, message: "missing English text" });
  if (!v.hu?.trim()) f.push({ level: "error", id, field: `${field}.hu`, message: "missing Hungarian text" });
  if (!v.en?.trim() || !v.hu?.trim()) return;
  const ve = voltagesIn(v.en);
  const vh = voltagesIn(v.hu);
  if (!same(ve, vh)) f.push({ level: "error", id, field, message: `voltage mismatch between languages: EN [${ve.join(", ")} V] vs HU [${vh.join(", ")} V]` });
  const ne = numbersIn(v.en);
  const nh = numbersIn(v.hu);
  if (same(ve, vh) && !same(ne, nh)) f.push({ level: "warning", id, field, message: `numbers differ between languages: EN [${ne.join(", ")}] vs HU [${nh.join(", ")}]` });
}

/** Module pins that the ESP32 drives (ESP output → module input). */
const MODULE_INPUT = /^(TRIG|DIN|DI|IN|RX|RXD|CS|SS|SCK|CLK|MOSI|SDI|PWM|CTRL|EN|SIG)$/i;
const LEVEL_SHIFT = /divider|level|shift|AHCT|osztó|szint|10k series|15k|kΩ|3\.3 V|3,3 V|0–3\.3/i;

function checkElectrical(f: Finding[], m: Module) {
  const pins = m.wiring.pins;
  const supplyPin = pins.find((p) => p.board === "3V3" || p.board === "5V" || /^GPIO\d+$/.test(p.board) && /^(VCC|VDD|VIN|V\+|\+)$/i.test(p.module.en));
  if (m.supply && supplyPin) {
    if (supplyPin.board === "3V3" && m.supply.min > 3.3 + 1e-9)
      f.push({ level: "error", id: m.id, field: "wiring.supply", message: `module needs ${m.supply.min}–${m.supply.max} V but is wired to 3V3` });
    if (supplyPin.board === "5V" && m.supply.max < 5 - 1e-9)
      f.push({ level: "error", id: m.id, field: "wiring.supply", message: `module allows max ${m.supply.max} V but is wired to 5V` });
  }
  if (m.logic === "5") {
    for (const p of pins) {
      if (!/^GPIO\d+$/.test(p.board)) continue;
      const cond = `${p.cond?.en ?? ""} ${p.cond?.hu ?? ""}`;
      if (LEVEL_SHIFT.test(cond)) continue;
      if (MODULE_INPUT.test(p.module.en))
        f.push({ level: "warning", id: m.id, field: `wiring.${p.board}`, message: `ESP drives the 5 V module input ${p.module.en} with 3.3 V; check the input threshold` });
      else
        f.push({ level: "error", id: m.id, field: `wiring.${p.board}`, message: "5 V logic signal reaches a 3.3 V GPIO without a divider or level shifter in the condition" });
    }
  }
  if (m.wiring.status === "needs-check" && m.wiring.pins.length) f.push({ level: "error", id: m.id, field: "wiring", message: "needs-check wiring must not list ready pins" });
  if (m.logic === "unknown" && m.wiring.status !== "needs-check") f.push({ level: "error", id: m.id, field: "logic", message: "unknown logic level but wiring is presented as ready" });
}

export function validateCatalog(c: Catalog, lock: Record<string, string> = {}): { findings: Finding[]; lock: Record<string, string> } {
  const f: Finding[] = [];
  const t = c.taxonomy;
  const ids = new Set(c.modules.map((m) => m.id));
  const known = (group: Record<string, unknown>, keys: string[], id: string, field: string) => {
    for (const k of keys) if (!(k in group)) f.push({ level: "error", id, field, message: `unknown taxonomy key "${k}"` });
  };
  const ref = c.pinouts["esp32-devkitc-v4"];
  const refPins = new Map<string, string[]>();
  for (const side of [ref.headers.left, ref.headers.right]) for (const p of side.pins) if (p[2] !== null) refPins.set(`GPIO${p[2]}`, p[5]);
  const newLock: Record<string, string> = {};

  for (const m of c.modules) {
    checkPair(f, m.id, "names", m.names, true);
    checkPair(f, m.id, "text.description", m.text.description, true);
    checkPair(f, m.id, "text.application", m.text.application, true);
    checkPair(f, m.id, "text.caution", m.text.caution, true);
    for (const k of ["other", "needs", "logicNote"] as const) if (m[k]) checkPair(f, m.id, k, m[k], false);
    m.troubleshooting.forEach((x, i) => {
      checkPair(f, m.id, `troubleshooting[${i}].s`, x.s, true);
      checkPair(f, m.id, `troubleshooting[${i}].f`, x.f, true);
    });
    m.wiring.pins.forEach((p) => {
      checkPair(f, m.id, `wiring.${p.board}.module`, p.module, true);
      if (p.cond) checkPair(f, m.id, `wiring.${p.board}.condition`, p.cond, false);
      if (/^GPIO\d+$/.test(p.board)) {
        const flags = refPins.get(p.board);
        if (!flags) f.push({ level: "error", id: m.id, field: `wiring.${p.board}`, message: "pin does not exist on the reference board" });
        else if (flags.includes("flash")) f.push({ level: "error", id: m.id, field: `wiring.${p.board}`, message: "pin is connected to the SPI flash" });
      }
    });
    known(t.categories, [m.category], m.id, "category");
    known(t.buses, m.bus, m.id, "bus");
    known(t.quantities, m.q, m.id, "q");
    known(t.roles, m.roles, m.id, "roles");
    known(t.rooms, m.rooms, m.id, "rooms");
    known(t.tasks, m.tasks, m.id, "tasks");
    known(t.technologies, m.tech, m.id, "tech");
    known(t.kinds, [m.kind], m.id, "kind");
    known(t.esphomeSupport, [m.esphome.support], m.id, "esphome.support");
    for (const p of m.params) if (!(p.k in c.params.keys)) f.push({ level: "error", id: m.id, field: `params.${p.k}`, message: "unknown parameter key" });
    for (const v of m.variants) for (const p of v.p ?? []) if (!(p.k in c.params.keys)) f.push({ level: "error", id: m.id, field: `variants.${v.id}.${p.k}`, message: "unknown parameter key" });
    for (const r of m.relations) if (r.id && !ids.has(r.id)) f.push({ level: "error", id: m.id, field: `relations.${r.t}`, message: `target ${r.id} does not exist` });
    if (!m.q.length && !m.roles.includes("bus-expander") && !m.roles.includes("interface")) f.push({ level: "warning", id: m.id, field: "q", message: "no measured quantity" });
    checkElectrical(f, m);
    // stale translations: the HU text was last reviewed against this EN text
    for (const field of ["description", "application", "caution"] as const) {
      const key = `${m.id}.text.${field}`;
      const h = textHash(m.text[field].en);
      newLock[key] = h;
      if (lock[key] && lock[key] !== h) f.push({ level: "warning", id: m.id, field: `text.${field}.hu`, message: "English text changed since the Hungarian text was last reviewed (stale translation)" });
    }
  }
  for (const task of c.tasks) {
    checkPair(f, task.id, "title", task.title, true);
    checkPair(f, task.id, "why", task.why, true);
    known(t.tasks, [task.id], task.id, "id");
    known(t.quantities, [...task.need, ...Object.keys(task.prefer), ...(task.penalty ?? [])], task.id, "need/prefer");
    for (const b of task.boost ?? []) if (!ids.has(b)) f.push({ level: "error", id: task.id, field: "boost", message: `module ${b} does not exist` });
    for (const b of task.boards ?? []) if (!c.boards.find((x) => x.id === b)) f.push({ level: "error", id: task.id, field: "boards", message: `board ${b} does not exist` });
    if (task.project && !c.projects.find((p) => p.id === task.project)) f.push({ level: "error", id: task.id, field: "project", message: `project ${task.project} does not exist` });
  }
  for (const p of c.projects) {
    checkPair(f, p.id, "title", p.title, true);
    checkPair(f, p.id, "goal", p.goal, true);
    if (p.ha.steps.en.length !== p.ha.steps.hu.length) f.push({ level: "error", id: p.id, field: "ha.steps", message: "EN and HU step counts differ" });
    if (p.checks.en.length !== p.checks.hu.length) f.push({ level: "error", id: p.id, field: "checks", message: "EN and HU check counts differ" });
    for (const mod of p.modules) if (!ids.has(mod.id)) f.push({ level: "error", id: p.id, field: "modules", message: `module ${mod.id} does not exist` });
    for (const [mid, , board] of p.wiring) {
      if (!ids.has(mid)) f.push({ level: "error", id: p.id, field: "wiring", message: `module ${mid} does not exist` });
      if (/^GPIO\d+$/.test(board) && !refPins.has(board)) f.push({ level: "error", id: p.id, field: `wiring.${board}`, message: "pin does not exist on the reference board" });
    }
    if (!/!secret api_key/.test(p.yamlText)) f.push({ level: "error", id: p.id, field: "yaml", message: "YAML must use !secret for the API key" });
    if (!p.validation?.ok) f.push({ level: "warning", id: p.id, field: "validation", message: "YAML not validated with the pinned ESPHome version" });
  }
  for (const b of c.boards) {
    checkPair(f, b.id, "text.summary", b.text.summary, true);
    checkPair(f, b.id, "text.limits", b.text.limits, true);
    if (!c.families.find((x) => x.id === b.family)) f.push({ level: "error", id: b.id, field: "family", message: `unknown family ${b.family}` });
  }
  for (const it of c.synonyms.intents) {
    for (const [group, keys] of Object.entries(it.set)) {
      const map = group === "q" ? t.quantities : group === "bus" ? t.buses : group === "tech" ? t.technologies : group === "task" ? t.tasks : group === "role" ? t.roles : null;
      if (!map) f.push({ level: "error", id: `synonym:${it.id}`, field: `set.${group}`, message: "unknown facet group" });
      else known(map, keys, `synonym:${it.id}`, `set.${group}`);
    }
  }
  return { findings: f, lock: newLock };
}
