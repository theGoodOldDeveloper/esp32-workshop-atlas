"use client";
/** Device-local user data, keyed by stable IDs so it works in both languages. Never translated. */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

const KEYS = { fav: "atlas.favorites.v1", notes: "atlas.notes.v1", compare: "atlas.compare.v1", plan: "atlas.plan.v1" } as const;
type Key = keyof typeof KEYS;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") window.addEventListener("storage", emit);

function read<T>(k: Key, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(KEYS[k]);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function write(k: Key, v: unknown) {
  try {
    window.localStorage.setItem(KEYS[k], JSON.stringify(v));
  } catch {
    /* storage full or disabled */
  }
  cache.delete(k);
  emit();
}

const cache = new Map<Key, { raw: string | null; value: unknown }>();
function snapshot<T>(k: Key, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(KEYS[k]);
  const c = cache.get(k);
  if (c && c.raw === raw) return c.value as T;
  const value = read(k, fallback);
  cache.set(k, { raw, value });
  return value;
}

function useStored<T>(k: Key, fallback: T): T {
  const subscribe = useCallback((cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, []);
  return useSyncExternalStore(subscribe, () => snapshot(k, fallback), () => fallback);
}

const EMPTY_LIST: string[] = [];
const EMPTY_NOTES: Record<string, string> = {};

export function useFavorites() {
  const fav = useStored<string[]>("fav", EMPTY_LIST);
  const toggle = (id: string) => write("fav", fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id]);
  return { fav, toggle, has: (id: string) => fav.includes(id) };
}

export function useNotes() {
  const notes = useStored<Record<string, string>>("notes", EMPTY_NOTES);
  const set = (id: string, text: string) => {
    const next = { ...notes };
    if (text.trim()) next[id] = text;
    else delete next[id];
    write("notes", next);
  };
  return { notes, set };
}

export function useCompareList() {
  const list = useStored<string[]>("compare", EMPTY_LIST);
  const toggle = (id: string) => write("compare", list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-4));
  return { list, toggle, set: (ids: string[]) => write("compare", ids.slice(0, 4)) };
}

export function usePlanStore<T>(fallback: T) {
  const plan = useStored<T>("plan", fallback);
  return { plan, save: (p: T) => write("plan", p) };
}

/** Export / import of favourites + notes + compare + plan (JSON). */
export function exportUserData() {
  return { kind: "esp32-atlas-user-data", version: 1, favorites: read("fav", []), notes: read("notes", {}), compare: read("compare", []), plan: read("plan", null) };
}
export function importUserData(data: unknown): number {
  const d = data as { kind?: string; favorites?: unknown; notes?: unknown; compare?: unknown; plan?: unknown };
  if (!d || d.kind !== "esp32-atlas-user-data") throw new Error("not an atlas export");
  let n = 0;
  if (Array.isArray(d.favorites)) {
    const merged = [...new Set([...read<string[]>("fav", []), ...d.favorites.filter((x): x is string => typeof x === "string")])];
    n += merged.length;
    write("fav", merged);
  }
  if (d.notes && typeof d.notes === "object") {
    const merged = { ...read<Record<string, string>>("notes", {}), ...(d.notes as Record<string, string>) };
    n += Object.keys(d.notes).length;
    write("notes", merged);
  }
  if (Array.isArray(d.compare)) write("compare", d.compare.slice(0, 4));
  if (d.plan) write("plan", d.plan);
  return n;
}

/** Hydration-safe "mounted" flag. */
export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
