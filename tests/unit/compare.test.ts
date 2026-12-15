import { describe, expect, it } from "vitest";
import { compareParams, parseCompareIds, RANKABLE } from "@/lib/compare";
import { toClientCatalog } from "@/lib/client-catalog";
import { catalog, clone } from "./helpers";

describe("compare", () => {
  const c = toClientCatalog(catalog());
  const known = (id: string) => c.modules.some((m) => m.id === id);

  it("the URL reproduces the comparison (order kept, max 4, unknown ids dropped)", () => {
    expect(parseCompareIds("M001,m005,XX9,M001,M002,M003,M004", known)).toEqual(["M001", "M005", "M002", "M003"]);
    expect(parseCompareIds(null, known)).toEqual([]);
  });

  it("uncertain values never win", () => {
    const a = clone(c.modules.find((m) => m.id === "M001")!);
    const b = clone(c.modules.find((m) => m.id === "M005")!);
    a.params = [{ k: "acc-rh", v: 1.8, st: "ds" }];
    b.params = [{ k: "acc-rh", v: 3, st: "ver" }];
    const rows = compareParams([a, b], c.params.keys);
    const row = rows.find((r) => r.key === "acc-rh")!;
    expect(row.cells[0].best).toBeFalsy(); // better value, but only typical (unverified)
    expect(row.cells[0].uncertain).toBe(true);
    expect(row.cells[1].best).toBeFalsy(); // a single certain value has nothing to beat
    b.params[0].st = "ver";
    a.params[0].st = "pub";
    const row2 = compareParams([a, b], c.params.keys).find((r) => r.key === "acc-rh")!;
    expect(row2.cells[0].best).toBe(true);
    expect(RANKABLE).not.toContain("ds");
  });

  it("marks rows that differ", () => {
    const rows = compareParams([c.modules[0], c.modules[0]], c.params.keys);
    expect(rows.every((r) => !r.differs)).toBe(true);
  });
});
