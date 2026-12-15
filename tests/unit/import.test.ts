import { describe, expect, it } from "vitest";
import { buildCatalog, diffCatalogs, expandAddress } from "@/lib/build/catalog";
import { loadInputs } from "@/lib/build/load";
import { clone } from "./helpers";

const shuffle = <T>(a: T[], seed = 7): T[] => {
  const out = [...a];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

describe("import", () => {
  const raw = loadInputs();
  const a = buildCatalog(raw);

  it("imports exactly 70 publication records keyed by id, with EN and HU text, in 7 original categories", () => {
    const pub = a.modules.filter((m) => m.origin === "publication");
    expect(pub).toHaveLength(70);
    expect(new Set(pub.map((m) => m.id)).size).toBe(70);
    expect(pub.map((m) => m.id)).toEqual(Array.from({ length: 70 }, (_, i) => `M${String(i + 1).padStart(3, "0")}`));
    expect(pub.every((m) => m.text.description.en && m.text.description.hu && m.original?.en && m.original?.hu)).toBe(true);
    expect(new Set(pub.map((m) => m.category)).size).toBe(7);
  });

  it("is idempotent and independent of record order (double import, shuffled)", () => {
    const shuffled = { ...clone(raw), sourceEn: shuffle(raw.sourceEn), sourceHu: shuffle(raw.sourceHu, 11) };
    const b = buildCatalog(shuffled);
    const c = buildCatalog(raw);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    expect(JSON.stringify(c)).toBe(JSON.stringify(a));
    const d = diffCatalogs(a, b);
    expect(d).toEqual({ added: [], removed: [], changed: [] });
  });

  it("keeps curated extensions (research records and enrichment) on re-import", () => {
    const b = buildCatalog(clone(raw));
    expect(b.modules.filter((m) => m.origin === "research").length).toBeGreaterThanOrEqual(20);
    const m5 = b.modules.find((m) => m.id === "M005")!;
    expect(m5.addresses.map((x) => x.v)).toEqual(["0x76", "0x77"]); // source only lists 0x76
    expect(m5.page).toBe(19);
  });

  it("reports changes as a machine-readable diff", () => {
    const changed = clone(raw);
    const rec = (changed.sourceEn as Record<string, unknown>[]).find((r) => JSON.stringify(r).includes('"M005"'))!;
    const key = Object.keys(rec)
      .filter((k) => typeof rec[k] === "string")
      .sort((x, y) => (rec[y] as string).length - (rec[x] as string).length)[0]; // longest text = description
    rec[key] = `${rec[key]} (edited)`;
    const b = buildCatalog(changed);
    const d = diffCatalogs(a, b);
    expect(d.changed.map((x) => x.id)).toContain("M005");
    expect(d.added).toEqual([]);
  });

  it("expands I²C address ranges", () => {
    expect(expandAddress("0x41–0x43")).toEqual(["0x41", "0x42", "0x43"]);
    expect(expandAddress("0x76")).toEqual(["0x76"]);
  });

  it("never turns unknown supply or logic into 0 / false", () => {
    for (const m of a.modules) {
      if (m.supplyState === "unknown") expect(m.supply).toBeNull();
      if (m.supply) expect(m.supply.min).toBeGreaterThan(0);
      expect(["3.3", "5", "unknown"]).toContain(m.logic);
      for (const p of m.params) if (p.st === "unknown") expect(p.v === null || p.v === undefined || p.v === "").toBe(true);
    }
  });

  it("links GY-521 as carrier of the MPU6050 chip", () => {
    const gy = a.modules.find((m) => m.aliases.some((x) => /GY-521/i.test(x)) || /GY-521/i.test(m.name) || m.carrierName === "GY-521");
    expect(gy).toBeDefined();
    expect(gy!.chip).toMatch(/MPU-?6050/);
  });
});
