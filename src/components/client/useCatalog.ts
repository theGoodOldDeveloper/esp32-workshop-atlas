"use client";
import { useEffect, useState } from "react";
import type { ClientCatalog } from "@/lib/client-catalog";
import { SearchEngine, createDocSearch } from "@/lib/search";
import type { SearchDoc } from "@/lib/build/guide";

let catalogPromise: Promise<ClientCatalog> | null = null;
let engine: SearchEngine | null = null;
let docsPromise: Promise<{ docs: SearchDoc[]; search: (q: string) => { id: string; score: number }[] }> | null = null;

export function loadCatalog(): Promise<ClientCatalog> {
  catalogPromise ??= fetch("/data/catalog.json").then((r) => {
    if (!r.ok) throw new Error(`catalog ${r.status}`);
    return r.json() as Promise<ClientCatalog>;
  });
  catalogPromise.catch(() => (catalogPromise = null));
  return catalogPromise;
}

export function useCatalog(): { cat: ClientCatalog | null; engine: SearchEngine | null; error: boolean } {
  const [cat, setCat] = useState<ClientCatalog | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    loadCatalog()
      .then((c) => {
        if (!alive) return;
        engine ??= new SearchEngine(c);
        setCat(c);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);
  return { cat, engine: cat ? engine : null, error };
}

export function useDocs(enabled: boolean) {
  const [state, setState] = useState<Awaited<NonNullable<typeof docsPromise>> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    docsPromise ??= Promise.all([fetch("/data/docs.json").then((r) => r.json() as Promise<{ docs: SearchDoc[] }>), loadCatalog()]).then(([d, c]) => ({
      docs: d.docs,
      search: createDocSearch(d.docs, [...c.synonyms.stop.en, ...c.synonyms.stop.hu]),
    }));
    docsPromise.then((s) => alive && setState(s)).catch(() => (docsPromise = null));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return state;
}
