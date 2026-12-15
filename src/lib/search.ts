/**
 * Offline bilingual search. One document per module (both languages indexed, so each ID appears once).
 * Pipeline: exact ID / part number → task recognition → intents (synonyms → removable filter chips) →
 * I²C address and voltage tokens (supply vs logic) → synonym-group expansion → MiniSearch free text.
 * Fuzzy matching is only used for "did you mean" suggestions, never to merge similar part numbers.
 */
import MiniSearch from "minisearch";
import type { ClientCatalog } from "./client-catalog";
import type { L10n, Lang, Task } from "./types";
import { compact, norm, phraseIndex, removePhrase, tokenize } from "./normalize";

type Mod = ClientCatalog["modules"][number];

export type ChipGroup = "q" | "bus" | "tech" | "addr" | "supply" | "logic" | "task" | "role";
export interface Chip {
  group: ChipGroup;
  key: string;
  /** the words of the query that produced the chip */
  phrase: string;
  intent?: string;
}
export interface Why {
  k: "exact" | "field" | "q" | "bus" | "tech" | "addr" | "supply" | "logic" | "task" | "variant";
  v: string;
}
export interface Hit {
  id: string;
  score: number;
  why: Why[];
}
export interface SearchOutput {
  query: string;
  hits: Hit[];
  chips: Chip[];
  task: Task | null;
  notes: L10n[];
  freeText: string[];
  suggestions: string[];
  loose: boolean;
  unknownExcluded: number; // modules excluded because a needed value is unknown (never treated as 0 or false)
}
export interface SearchOptions {
  /** chips the user removed, as "group:key" (e.g. "q:humidity") */
  ignore?: string[];
  lang?: Lang;
}

const LOGIC_WORDS = ["logic", "logika", "logikai", "logikaval", "jelszint", "jelszintu", "level", "signal", "jel", "io", "gpio szint"];
const SUPPLY_WORDS = ["supply", "tap", "tapfeszultseg", "tapfeszultsegu", "power", "powered", "vcc", "vin", "taprol", "tapon", "tapellatas"];
const wordMatch = (list: string[]) => (t: string) => list.some((w) => (w.length >= 4 ? t.startsWith(w) : t === w));
const isLogicWord = wordMatch(LOGIC_WORDS);
const isSupplyWord = wordMatch(SUPPLY_WORDS);

interface PreparedIntent {
  id: string;
  phrases: string[];
  set: Record<string, string[]>;
  note?: L10n;
}

export class SearchEngine {
  readonly cat: ClientCatalog;
  private ms: MiniSearch;
  private exact = new Map<string, Set<string>>();
  private intents: PreparedIntent[];
  private groups: string[][];
  private stop: Set<string>;
  private tasks: { task: Task; strong: string[]; keywords: string[] }[];
  private byId: Map<string, Mod>;
  private vocab: string[];

  constructor(cat: ClientCatalog) {
    this.cat = cat;
    this.byId = new Map(cat.modules.map((m) => [m.id, m]));
    const tx = cat.taxonomy;
    const lbl = (map: Record<string, L10n>, keys: string[]) => keys.map((k) => (map[k] ? `${map[k].en} ${map[k].hu}` : k)).join(" ");
    const docs = cat.modules.map((m) => ({
      id: m.id,
      ids: [m.id, m.name, m.chip ?? "", m.carrierName ?? "", ...m.name.split("/"), ...m.variants.flatMap((v) => [v.id, v.name])].join(" "),
      names: `${m.names.en} ${m.names.hu}`,
      aliases: m.aliases.join(" "),
      addr: m.addresses.flatMap((a) => a.all).join(" "),
      facets: [lbl(tx.quantities, m.q), lbl(tx.buses, m.bus), lbl(tx.categories, [m.category]), lbl(tx.tasks, m.tasks), lbl(tx.technologies, m.tech), lbl(tx.roles, m.roles), m.esphome.platforms.join(" ")].join(" "),
      text: [m.text.description, m.text.application, m.text.caution, m.other, m.needs].filter(Boolean).map((x) => `${x!.en} ${x!.hu}`).join(" "),
    }));
    this.ms = new MiniSearch({
      fields: ["ids", "names", "aliases", "addr", "facets", "text"],
      storeFields: [],
      tokenize: (s) => tokenize(s),
      processTerm: (t) => t,
      searchOptions: { boost: { ids: 8, names: 5, aliases: 5, addr: 4, facets: 2, text: 1 }, prefix: (t) => t.length >= 3, fuzzy: false },
    });
    this.ms.addAll(docs);
    const addExact = (key: string, id: string) => {
      const k = compact(key);
      if (k.length < 2) return;
      if (!this.exact.has(k)) this.exact.set(k, new Set());
      this.exact.get(k)!.add(id);
    };
    for (const m of cat.modules) {
      [m.id, m.name, m.names.en, m.names.hu, m.chip ?? "", m.carrierName ?? "", ...m.aliases, ...m.name.split("/"), ...m.variants.flatMap((v) => [v.id, v.name])].forEach((k) => k && addExact(k, m.id));
    }
    this.intents = cat.synonyms.intents
      .map((i) => ({ id: i.id, set: i.set, note: i.note, phrases: [...new Set([...i.en, ...i.hu].map(norm))].filter(Boolean).sort((a, b) => b.length - a.length) }))
      .sort((a, b) => (b.phrases[0]?.length ?? 0) - (a.phrases[0]?.length ?? 0));
    this.groups = cat.synonyms.groups.map((g) => [...new Set([...g.en, ...g.hu].map(norm))].sort((a, b) => b.length - a.length));
    this.stop = new Set([...cat.synonyms.stop.en, ...cat.synonyms.stop.hu].map(norm));
    const words = new Set<string>();
    const addWords = (txt: string) => tokenize(txt).forEach((w) => w.length >= 3 && !/\d/.test(w) && words.add(w));
    for (const i of cat.synonyms.intents) [...i.en, ...i.hu].forEach(addWords);
    for (const g of cat.synonyms.groups) [...g.en, ...g.hu].forEach(addWords);
    for (const grp of Object.values(tx)) for (const v of Object.values(grp as Record<string, L10n>)) addWords(`${v.en} ${v.hu}`);
    for (const m of cat.modules) addWords(`${m.names.en} ${m.names.hu} ${m.aliases.join(" ")}`);
    this.vocab = [...words].sort();
    this.tasks = cat.tasks.map((task) => ({ task, strong: task.strong.map(norm), keywords: [...new Set(task.keywords.map(norm))].sort((a, b) => b.length - a.length) }));
  }

  /** "Did you mean": corrects unknown words against the bilingual vocabulary; part numbers are never altered. */
  suggest(query: string): string[] {
    const toks = tokenize(query);
    const known = new Set(this.vocab);
    let changed = false;
    const fixed = toks.map((tok) => {
      if (tok.length < 4 || /\d/.test(tok) || known.has(tok)) return tok;
      const max = tok.length >= 7 ? 2 : 1;
      let best: { w: string; d: number } | null = null;
      for (const w of this.vocab) {
        const dist = editDistance(tok, w, max);
        if (dist <= max && (!best || dist < best.d || (dist === best.d && w.length < best.w.length))) best = { w, d: dist };
      }
      if (best) changed = true;
      return best?.w ?? tok;
    });
    const out: string[] = [];
    if (changed) {
      const q = fixed.join(" ");
      if (this.search(q).hits.length) out.push(q);
    }
    return out;
  }

  module(id: string) {
    return this.byId.get(id);
  }

  /** Task recognition: strong phrase, or at least `min` keyword phrases (prefix match for ≥ 4 letters). */
  detectTask(q: string): { task: Task; consumed: string[]; score: number } | null {
    let best: { task: Task; consumed: string[]; score: number } | null = null;
    for (const t of this.tasks) {
      const consumed: string[] = [];
      const spans: [number, number][] = [];
      // a phrase counts once per position: "paratartalom" must not also count as "para"
      const take = (p: string, prefix: boolean) => {
        const i = phraseIndex(q, p, prefix);
        if (i < 0) return false;
        const end = i + p.length;
        if (spans.some(([a, b]) => i < b && end > a)) return false;
        spans.push([i, end]);
        consumed.push(p);
        return true;
      };
      let strong = 0;
      for (const s of t.strong) if (take(s, true)) strong++;
      let kw = 0;
      for (const k of t.keywords) if (take(k, k.length >= 4)) kw++;
      const ok = strong > 0 || kw >= (t.task.min ?? 2);
      const score = strong * 3 + kw;
      if (ok && (!best || score > best.score)) best = { task: t.task, consumed, score };
    }
    return best;
  }

  search(query: string, opts: SearchOptions = {}): SearchOutput {
    const ignore = new Set(opts.ignore ?? []);
    const out: SearchOutput = { query, hits: [], chips: [], task: null, notes: [], freeText: [], suggestions: [], loose: false, unknownExcluded: 0 };
    let rest = norm(query);
    if (!rest) return out;

    // 1. exact id / part number (whole query or any token)
    const exactIds = new Map<string, string>();
    const whole = compact(query);
    for (const id of this.exact.get(whole) ?? []) exactIds.set(id, query);
    for (const tok of tokenize(query)) for (const id of this.exact.get(compact(tok)) ?? []) if (!exactIds.has(id)) exactIds.set(id, tok);
    const exactOnly = exactIds.size > 0 && (this.exact.get(whole)?.size ?? 0) > 0;

    // 2. task recognition
    const det = exactOnly ? null : this.detectTask(rest);
    if (det && !ignore.has(`task:${det.task.id}`)) {
      out.task = det.task;
      out.chips.push({ group: "task", key: det.task.id, phrase: det.consumed.join(" ") });
      for (const p of det.consumed.sort((a, b) => b.length - a.length)) rest = removePhrase(rest, p, p.length >= 4);
    }

    // 3. intents
    const constraints: Record<string, Set<string>> = { q: new Set(), bus: new Set(), tech: new Set(), role: new Set() };
    if (!exactOnly) {
      for (const it of this.intents) {
        for (const ph of it.phrases) {
          if (phraseIndex(rest, ph) < 0) continue;
          const keys = Object.entries(it.set);
          const ignored = keys.every(([g, ks]) => ks.every((k) => ignore.has(`${g}:${k}`)));
          if (ignored) break;
          rest = removePhrase(rest, ph);
          for (const [g, ks] of keys) for (const k of ks) {
            if (ignore.has(`${g}:${k}`)) continue;
            constraints[g] ??= new Set();
            if (!constraints[g].has(k)) {
              constraints[g].add(k);
              out.chips.push({ group: g as ChipGroup, key: k, phrase: ph, intent: it.id });
            }
          }
          if (it.note) out.notes.push(it.note);
          break;
        }
      }
    }

    // 4. addresses and voltages
    let tokens = rest.split(" ").filter(Boolean);
    const addr: string[] = [];
    let supplyV: number | null = null;
    let logicV: string | null = null;
    const keep: string[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      const a = t.match(/^0x([0-9a-f]{1,2})$/);
      if (a) {
        const v = "0x" + a[1].padStart(2, "0");
        if (!ignore.has(`addr:${v}`)) {
          addr.push(v);
          out.chips.push({ group: "addr", key: v, phrase: t });
          continue;
        }
      }
      const v = t.match(/^(\d+(?:\.\d+)?)v$/);
      if (v) {
        const val = parseFloat(v[1]);
        const near = [tokens[i - 2], tokens[i - 1], tokens[i + 1], tokens[i + 2]].filter((x): x is string => !!x);
        const isLogic = near.some(isLogicWord);
        if (isLogic && (val === 3.3 || val === 5) && !ignore.has(`logic:${val}`)) {
          logicV = String(val);
          out.chips.push({ group: "logic", key: String(val), phrase: t });
          continue;
        }
        if (!ignore.has(`supply:${val}`)) {
          supplyV = val;
          out.chips.push({ group: "supply", key: String(val), phrase: t });
          continue;
        }
      }
      keep.push(t);
    }
    const usedVolt = logicV !== null || supplyV !== null;
    tokens = usedVolt ? keep.filter((t) => !isLogicWord(t) && !isSupplyWord(t)) : keep;

    // 5. groups (expansion only) and stop words
    let text = tokens.join(" ");
    const orQueries: string[][] = [];
    for (const g of this.groups) {
      const hit = g.find((p) => phraseIndex(text, p) >= 0);
      if (hit) {
        orQueries.push(g);
        text = removePhrase(text, hit);
      }
    }
    const free = text.split(" ").filter((t) => t && !this.stop.has(t));
    const freeNotExact = free.filter((t) => !this.exact.has(compact(t)));
    out.freeText = [...free, ...orQueries.map((g) => g[0])];

    // 6. candidate set from constraints
    let candidates = this.cat.modules.filter((m) => {
      for (const k of constraints.q) if (!m.q.includes(k)) return false;
      for (const k of constraints.bus) if (!m.bus.includes(k)) return false;
      for (const k of constraints.tech) if (!m.tech.includes(k)) return false;
      for (const k of constraints.role) if (!m.roles.includes(k)) return false;
      if (addr.length && !addr.every((a) => m.addresses.some((o) => o.all.includes(a)))) return false;
      return true;
    });
    if (supplyV !== null) {
      const v = supplyV;
      out.unknownExcluded += candidates.filter((m) => m.supplyState === "unknown").length;
      candidates = candidates.filter((m) => m.supply && m.supply.min <= v + 1e-9 && m.supply.max >= v - 1e-9);
    }
    if (logicV) {
      out.unknownExcluded += candidates.filter((m) => m.logic === "unknown").length;
      candidates = candidates.filter((m) => m.logic === logicV);
    }
    if (out.task && out.task.need.length) candidates = candidates.filter((m) => m.q.some((q) => out.task!.need.includes(q)) || out.task!.boost?.includes(m.id));
    const candIds = new Set(candidates.map((m) => m.id));

    // 7. free text
    const scores = new Map<string, { s: number; why: Why[] }>();
    const add = (id: string, s: number, why?: Why) => {
      const e = scores.get(id) ?? { s: 0, why: [] };
      e.s += s;
      if (why && !e.why.some((w) => w.k === why.k && w.v === why.v)) e.why.push(why);
      scores.set(id, e);
    };
    const hasFree = freeNotExact.length > 0 || orQueries.length > 0;
    if (hasFree) {
      const queries: (string | { combineWith: "OR"; queries: string[] })[] = [...freeNotExact, ...orQueries.map((g) => ({ combineWith: "OR" as const, queries: g }))];
      const run = (mode: "AND" | "OR") => this.ms.search({ combineWith: mode, queries } as never, { filter: (r) => candIds.has(r.id as string) });
      let res = run("AND");
      if (!res.length && queries.length > 1) {
        res = run("OR");
        out.loose = res.length > 0;
      }
      for (const r of res) {
        const fields = new Set(Object.values(r.match).flat());
        add(r.id as string, r.score, undefined);
        for (const f of fields) add(r.id as string, 0, { k: "field", v: f });
      }
    }
    for (const [id, tok] of exactIds) {
      if (!candIds.has(id) && !exactOnly) continue;
      add(id, 1000, { k: "exact", v: tok });
    }
    if (!hasFree && !exactIds.size) for (const m of candidates) add(m.id, 0);

    // 8. annotate constraints and task ranking
    for (const [id, e] of scores) {
      const m = this.byId.get(id)!;
      for (const k of constraints.q) e.why.push({ k: "q", v: k });
      for (const k of constraints.bus) e.why.push({ k: "bus", v: k });
      for (const k of constraints.tech) e.why.push({ k: "tech", v: k });
      for (const a of addr) {
        const opt = m.addresses.find((o) => o.all.includes(a));
        e.why.push({ k: "addr", v: opt ? `${a}${opt.c ? ` – ${opt.c[opts.lang ?? "en"]}` : ""}` : a });
      }
      if (supplyV !== null) e.why.push({ k: "supply", v: String(supplyV) });
      if (logicV) e.why.push({ k: "logic", v: logicV });
      if (out.task) {
        const t = out.task;
        let ts = m.q.reduce((s, q) => s + (t.prefer[q] ?? 0), 0);
        if (t.boost?.includes(m.id)) ts += 6;
        if (m.tasks.includes(t.id)) ts += 4; // curated: the card itself names this task
        e.s += ts * 10;
        const matched = m.q.filter((q) => t.prefer[q]).sort((a, b) => (t.prefer[b] ?? 0) - (t.prefer[a] ?? 0));
        if (matched.length) e.why.push({ k: "task", v: matched.join(",") });
      }
      const v = m.variants.find((x) => exactIds.get(m.id) && compact(x.name) === compact(exactIds.get(m.id)!));
      if (v) e.why.push({ k: "variant", v: v.name });
    }
    out.hits = [...scores.entries()]
      .map(([id, e]) => ({ id, score: e.s, why: e.why }))
      .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));

    // 9. suggestions (fuzzy, names only) when nothing matched
    if (!out.hits.length && (freeNotExact.length || exactIds.size === 0)) {
      out.suggestions = this.suggest(query);
    }
    return out;
  }
}

/** Optimal string alignment distance (Levenshtein + adjacent transposition), capped. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** Full-text search over publication chapters, figures, tables, examples, troubleshooting, boards and tasks. */
export interface DocHit {
  id: string;
  score: number;
}
export function createDocSearch(docs: { id: string; title: L10n; text: L10n }[], stop: string[]) {
  const stopSet = new Set(stop.map(norm));
  const ms = new MiniSearch({
    fields: ["title", "text"],
    storeFields: [],
    tokenize: (s) => tokenize(s),
    processTerm: (t) => (stopSet.has(t) ? null : t),
    searchOptions: { boost: { title: 3 }, prefix: (t) => t.length >= 3, fuzzy: false },
  });
  ms.addAll(docs.map((d) => ({ id: d.id, title: `${d.title.en} ${d.title.hu}`, text: `${d.text.en} ${d.text.hu}` })));
  return (q: string): DocHit[] => {
    const terms = tokenize(q).filter((t) => !stopSet.has(t));
    if (!terms.length) return [];
    let res = ms.search(terms.join(" "), { combineWith: "AND" });
    if (!res.length && terms.length > 1) res = ms.search(terms.join(" "), { combineWith: "OR" });
    return res.map((r) => ({ id: r.id as string, score: r.score }));
  };
}
