"use client";
import Link from "next/link";
import type { Lang } from "@/lib/types";
import type { DictKey } from "@/lib/i18n";
import { useCompareList, useFavorites, useMounted, useNotes } from "./storage";

type Labels = Record<"favorite" | "unfavorite" | "compare" | "inCompare" | "planner" | "note" | "notePlaceholder" | "compareOpen", string>;
export type { DictKey };

export function ModuleActions({ id, lang, labels }: { id: string; lang: Lang; labels: Labels }) {
  const mounted = useMounted();
  const fav = useFavorites();
  const cmp = useCompareList();
  const isFav = mounted && fav.has(id);
  const inCmp = mounted && cmp.list.includes(id);
  return (
    <div className="flex flex-wrap gap-2 no-print">
      <button type="button" className={`btn ${isFav ? "border-gold-500 bg-gold-100" : ""}`} aria-pressed={isFav} onClick={() => fav.toggle(id)} data-testid="fav-toggle">
        <span aria-hidden>{isFav ? "★" : "☆"}</span> {isFav ? labels.unfavorite : labels.favorite}
      </button>
      <button type="button" className={`btn ${inCmp ? "btn-primary" : ""}`} aria-pressed={inCmp} onClick={() => cmp.toggle(id)}>
        <span aria-hidden>⇄</span> {inCmp ? labels.inCompare : labels.compare}
      </button>
      {inCmp && cmp.list.length >= 2 && (
        <Link className="btn" href={`/${lang}/compare?ids=${cmp.list.join(",")}`}>
          {labels.compareOpen} ({cmp.list.length})
        </Link>
      )}
      <Link className="btn" href={`/${lang}/planner?add=${id}`}>
        <span aria-hidden>🔌</span> {labels.planner}
      </Link>
    </div>
  );
}

export function ModuleNote({ id, label, placeholder }: { id: string; label: string; placeholder: string }) {
  const mounted = useMounted();
  const { notes, set } = useNotes();
  return (
    <div className="no-print mt-4">
      <label htmlFor={`note-${id}`} className="mb-1 block text-sm font-semibold text-slate-700">
        📝 {label}
      </label>
      <textarea
        id={`note-${id}`}
        // notes are the user's own text: never translated, keyed by ID
        translate="no"
        className="min-h-20 w-full"
        placeholder={placeholder}
        value={mounted ? notes[id] ?? "" : ""}
        onChange={(e) => set(id, e.target.value)}
        data-testid="note"
      />
    </div>
  );
}
