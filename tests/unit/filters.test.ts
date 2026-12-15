import { describe, expect, it } from "vitest";
import { applyFilters, emptyFilters, facetCounts, filtersFromParams, filtersToParams, relaxations } from "@/lib/filters";
import { toClientCatalog } from "@/lib/client-catalog";
import { catalog } from "./helpers";

const mods = () => toClientCatalog(catalog()).modules;

describe("filters", () => {
  it("OR inside a group, AND between groups", () => {
    const s = emptyFilters();
    s.sel.bus = ["i2c", "onewire"];
    const or = applyFilters(mods(), s).list;
    expect(or.every((m) => m.bus.includes("i2c") || m.bus.includes("onewire"))).toBe(true);
    s.sel.q = ["humidity"];
    const and = applyFilters(mods(), s).list;
    expect(and.every((m) => m.q.includes("humidity") && (m.bus.includes("i2c") || m.bus.includes("onewire")))).toBe(true);
    expect(and.length).toBeLessThan(or.length);
  });

  it("“has all of” for measured quantities and exclusions", () => {
    const s = emptyFilters();
    s.sel.q = ["temperature", "humidity", "pressure"];
    s.qAll = true;
    const all = applyFilters(mods(), s).list;
    expect(all.map((m) => m.id)).toContain("M005");
    expect(all.every((m) => ["temperature", "humidity", "pressure"].every((q) => m.q.includes(q)))).toBe(true);
    s.not.origin = ["research"];
    expect(applyFilters(mods(), s).list.every((m) => m.origin === "publication")).toBe(true);
  });

  it("numeric supply filter excludes and counts unknown values instead of treating them as 0", () => {
    const s = emptyFilters();
    s.num = [{ k: "supply", op: "has", v: 5 }];
    const r = applyFilters(mods(), s);
    expect(r.list.every((m) => m.supply && m.supply.min <= 5 && m.supply.max >= 5)).toBe(true);
    expect(r.unknownExcluded).toBe(mods().filter((m) => !m.supply).length);
  });

  it("round-trips through the URL without clashing with the search query", () => {
    const s = emptyFilters();
    s.sel.q = ["humidity"];
    s.sel.bus = ["i2c"];
    s.not.cert = ["needs-check"];
    s.qAll = true;
    s.num = [{ k: "supply", op: "has", v: 3.3 }];
    const p = filtersToParams(s, new URLSearchParams("q=humidity%20I2C"));
    expect(p.get("q")).toBe("humidity I2C");
    expect(filtersFromParams(new URLSearchParams(p.toString()))).toEqual(s);
  });

  it("suggests relaxing a facet but never the logic level", () => {
    const s = emptyFilters();
    s.sel.logic = ["5"];
    s.sel.q = ["humidity"];
    const r = applyFilters(mods(), s);
    expect(r.list).toHaveLength(0);
    const rel = relaxations(mods(), s);
    expect(rel.some((x) => x.facet === "logic")).toBe(false);
  });

  it("counts per facet value", () => {
    const c = facetCounts(mods(), emptyFilters());
    expect(c.origin.publication).toBe(70);
  });
});
