import type { Catalog } from "./types";

/** The catalog shipped to the browser (search, filters, planner, compare). Drops the raw source copies and research records. */
export type ClientCatalog = Omit<Catalog, "modules" | "examples" | "boards" | "displays"> & {
  modules: Omit<Catalog["modules"][number], "original">[];
  examples: Catalog["examples"];
  boards: Omit<Catalog["boards"][number], "src">[];
  displays: Omit<Catalog["displays"][number], "src">[];
};

export function toClientCatalog(c: Catalog): ClientCatalog {
  return {
    ...c,
    modules: c.modules.map((m) => {
      const { original: _original, ...rest } = m;
      return rest;
    }),
    // the raw research records are rendered on the server only
    boards: c.boards.map(({ src: _src, ...b }) => b),
    displays: c.displays.map(({ src: _src, ...d }) => d),
  };
}
