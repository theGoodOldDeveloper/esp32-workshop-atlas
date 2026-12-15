import type { Catalog } from "./types";

/** The catalog shipped to the browser (search, filters, planner, compare). Drops the raw source copies. */
export type ClientCatalog = Omit<Catalog, "modules" | "examples"> & {
  modules: Omit<Catalog["modules"][number], "original">[];
  examples: Catalog["examples"];
};

export function toClientCatalog(c: Catalog): ClientCatalog {
  return {
    ...c,
    modules: c.modules.map((m) => {
      const { original: _original, ...rest } = m;
      return rest;
    }),
  };
}
