"use client";
import Link from "next/link";
import { useState } from "react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useCatalog } from "./useCatalog";
import { exportUserData, importUserData, useFavorites, useMounted, useNotes } from "./storage";
import { download } from "./CopyButton";

export function Favorites({ lang }: { lang: Lang }) {
  const { cat } = useCatalog();
  const mounted = useMounted();
  const fav = useFavorites();
  const { notes, set } = useNotes();
  const [msg, setMsg] = useState<string | null>(null);
  if (!cat || !mounted) return <p aria-busy="true">{t(lang, "search.loading")}</p>;
  const ids = [...new Set([...fav.fav, ...Object.keys(notes)])].filter((id) => cat.modules.some((m) => m.id === id));
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => download("esp32-atlas-favorites.json", JSON.stringify(exportUserData(), null, 2), "application/json")} data-testid="fav-export">
          ⬇ {t(lang, "favorites.export")}
        </button>
        <label className="btn cursor-pointer">
          ⬆ {t(lang, "favorites.import")}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            data-testid="fav-import"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const n = importUserData(JSON.parse(await f.text()));
                setMsg(t(lang, "favorites.imported", { n }));
              } catch {
                setMsg(t(lang, "favorites.importError"));
              }
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {msg && (
        <p className="mb-3 text-sm" role="status">
          {msg}
        </p>
      )}
      {ids.length === 0 ? (
        <p className="card p-4 text-slate-600">{t(lang, "favorites.empty")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2" data-testid="fav-list">
          {ids.map((id) => {
            const m = cat.modules.find((x) => x.id === id)!;
            const isFav = fav.has(id);
            return (
              <li key={id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/${lang}/modules/${id}`} className="font-semibold">
                    <span className="font-mono text-xs text-slate-500">{id}</span> {m.names[lang]}
                  </Link>
                  <button type="button" className="btn !min-h-8 !py-1 text-xs" aria-pressed={isFav} onClick={() => fav.toggle(id)}>
                    {isFav ? "★" : "☆"} {isFav ? t(lang, "module.unfavorite") : t(lang, "module.favorite")}
                  </button>
                </div>
                <label className="mt-2 block text-sm text-slate-600" htmlFor={`n-${id}`}>
                  {t(lang, "favorites.notes")}
                </label>
                <textarea id={`n-${id}`} translate="no" className="w-full" value={notes[id] ?? ""} onChange={(e) => set(id, e.target.value)} placeholder={t(lang, "module.notePlaceholder")} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
