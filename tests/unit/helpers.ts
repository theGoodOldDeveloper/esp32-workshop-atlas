import { buildCatalog } from "@/lib/build/catalog";
import { loadInputs } from "@/lib/build/load";
import { toClientCatalog } from "@/lib/client-catalog";
import { SearchEngine } from "@/lib/search";
import type { Catalog } from "@/lib/types";

let cached: Catalog | null = null;
export function catalog(): Catalog {
  cached ??= buildCatalog(loadInputs());
  return cached;
}
let engine: SearchEngine | null = null;
export function engineFor(): SearchEngine {
  engine ??= new SearchEngine(toClientCatalog(catalog()));
  return engine;
}
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
