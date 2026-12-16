/** Matching of free-text questions to the curated answers of the task chooser (pure, shared by server and client). */
import type { Answer, BoardLite, DisplayLite, Lang } from "./types";
import { hwNorm } from "./hw";

export interface AnswerHit {
  answer: Answer;
  score: number;
  matched: string[];
}

/** Keyword score in both languages; Hungarian inflection is tolerated by prefix matching of words ≥ 5 letters. */
export function matchAnswers(answers: Answer[], q: string): AnswerHit[] {
  const toks = hwNorm(q).split(/\s+/).filter((t) => t.length > 0);
  if (!toks.length) return [];
  const hits: AnswerHit[] = [];
  for (const a of answers) {
    const keys = [...new Set([...a.keys.en, ...a.keys.hu])];
    const matched = new Set<string>();
    for (const t of toks) {
      for (const k of keys) {
        if (t === k || (k.length >= 5 && t.startsWith(k)) || (t.length >= 5 && k.startsWith(t))) matched.add(k);
      }
    }
    if (!matched.size) continue;
    hits.push({ answer: a, score: matched.size, matched: [...matched] });
  }
  hits.sort((x, y) => y.score - x.score || x.answer.id.localeCompare(y.answer.id));
  // short questions may match on one strong word; longer ones need two
  const need = toks.length <= 2 ? 1 : 2;
  return hits.filter((h) => h.score >= need);
}

export function pickHref(lang: Lang, p: Answer["picks"][number]): string {
  const base = p.type === "display" ? "displays" : p.type === "board" ? "boards" : p.type === "project" ? "projects" : "modules";
  return `/${lang}/${base}/${p.id}`;
}

export function answerNames(cat: { boards: BoardLite[]; displays: DisplayLite[]; modules: { id: string; names: { en: string; hu: string } }[]; projects: { id: string; title: { en: string; hu: string } }[] }, lang: Lang): Record<string, string> {
  const n: Record<string, string> = {};
  for (const b of cat.boards) n[`board:${b.id}`] = b.code ? `${b.code} · ${b.name}` : b.name;
  for (const d of cat.displays) n[`display:${d.id}`] = d.code ? `${d.code} · ${d.name}` : d.name;
  for (const m of cat.modules) n[`module:${m.id}`] = `${m.id} · ${m.names[lang]}`;
  for (const p of cat.projects) n[`project:${p.id}`] = `${p.id} · ${p.title[lang]}`;
  return n;
}

