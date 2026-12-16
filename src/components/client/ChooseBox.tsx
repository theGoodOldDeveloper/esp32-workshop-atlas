"use client";
/** Free-text question → best curated answer, plus matching boards, displays and modules. The question lives in ?q=. */
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Lang } from "@/lib/types";
import { answerNames, matchAnswers } from "@/lib/answers";
import { boardDoc, displayDoc, hwSearch } from "@/lib/hw";
import { AnswerCard } from "../AnswerCard";
import { useCatalog } from "./useCatalog";

export function ChooseBox({ lang }: { lang: Lang }) {
  const H = lang === "hu";
  const { cat, engine } = useCatalog();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = params?.get("q") ?? "";
  const names = useMemo(() => (cat ? answerNames(cat, lang) : {}), [cat, lang]);
  const answers = useMemo(() => (cat && q ? matchAnswers(cat.answers, q) : []), [cat, q]);
  const hw = useMemo(() => (cat && q ? hwSearch([...cat.boards.map(boardDoc), ...cat.displays.map(displayDoc)], q, 6) : []), [cat, q]);
  const mods = useMemo(() => (engine && q ? engine.search(q, { lang, ignore: [] }).hits.slice(0, 6) : []), [engine, q, lang]);
  const ask = (v: string) => {
    const p = new URLSearchParams(params?.toString());
    if (v) p.set("q", v);
    else p.delete("q");
    router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
    setTimeout(() => window.dispatchEvent(new Event("atlas:urlchange")), 0);
  };
  const best = answers[0];
  return (
    <div>
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(String(new FormData(e.currentTarget).get("q") ?? "").trim());
        }}
      >
        <input name="q" type="search" key={q} defaultValue={q} className="input flex-1" placeholder={H ? "Mire kell? Pl. „elemes hőmérő a kertbe”" : "What do you need? E.g. “battery thermometer for the garden”"} aria-label={H ? "Kérdés" : "Question"} data-testid="choose-q" />
        <button className="btn btn-primary" type="submit">
          {H ? "Válasz" : "Answer"}
        </button>
      </form>
      {cat && (
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {cat.answers.map((a) => (
            <li key={a.id}>
              <button type="button" className="chip" onClick={() => ask(a.q[lang])}>
                {a.q[lang]}
              </button>
            </li>
          ))}
        </ul>
      )}
      {q && cat && (
        <div className="mt-4 space-y-4" aria-live="polite">
          {best ? (
            <AnswerCard lang={lang} a={best.answer} names={names} />
          ) : (
            <p className="card p-3 text-slate-700" data-testid="choose-none">
              {H ? "Erre még nincs kidolgozott válasz. Az alábbi találatok kiindulópontnak jók – vagy fogalmazd meg másként." : "There is no worked answer for this yet. The matches below are a starting point – or rephrase the question."}
            </p>
          )}
          {answers.length > 1 && (
            <p className="text-sm">
              {H ? "Ez is érdekelhet: " : "Also relevant: "}
              {answers.slice(1, 3).map((h) => (
                <button key={h.answer.id} type="button" className="chip mr-1" onClick={() => ask(h.answer.q[lang])}>
                  {h.answer.q[lang]}
                </button>
              ))}
            </p>
          )}
          {(hw.length > 0 || mods.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {hw.length > 0 && (
                <div className="card p-3">
                  <h2 className="font-semibold text-navy-900">{H ? "Panelek és kijelzők" : "Boards and displays"}</h2>
                  <ul className="mt-1 space-y-1 text-sm">
                    {hw.map((h) => (
                      <li key={h.doc.id}>
                        <Link href={`/${lang}/${h.doc.type === "display" ? "displays" : "boards"}/${h.doc.id}`}>{h.doc.code ? `${h.doc.code} · ${h.doc.name}` : h.doc.name}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {mods.length > 0 && (
                <div className="card p-3">
                  <h2 className="font-semibold text-navy-900">{H ? "Szenzorok és modulok" : "Sensors and modules"}</h2>
                  <ul className="mt-1 space-y-1 text-sm">
                    {mods.map((h) => (
                      <li key={h.id}>
                        <Link href={`/${lang}/modules/${h.id}`}>{names[`module:${h.id}`] ?? h.id}</Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm">
                    <Link href={`/${lang}/modules?q=${encodeURIComponent(q)}`}>{H ? "Összes találat szűrőkkel →" : "All results with filters →"}</Link>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
