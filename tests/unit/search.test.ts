import { describe, expect, it } from "vitest";
import { engineFor } from "./helpers";

const ids = (q: string, lang: "en" | "hu" = "en") => engineFor().search(q, { lang }).hits.map((h) => h.id);
const mod = (id: string) => engineFor().module(id)!;

describe("bilingual search – acceptance", () => {
  it.each(["humidity", "páratartalom", "paratartalom I2C", "Páratartalom i2c"])("%s finds M005 once and never the BMP280", (q) => {
    for (const lang of ["en", "hu"] as const) {
      const r = ids(q, lang);
      expect(r).toContain("M005");
      expect(r.filter((x) => x === "M005")).toHaveLength(1);
      expect(r).not.toContain("M006");
    }
    expect(mod("M006").q).not.toContain("humidity");
  });

  it.each(["reed switch", "reed kontaktus", "Reed-kontaktus"])("%s → M022 first", (q) => {
    expect(ids(q, "en")[0]).toBe("M022");
    expect(ids(q, "hu")[0]).toBe("M022");
  });

  it.each(["M005", "bme 280", "BME-280", "bme280"])("%s → BME280 first (publication page 19)", (q) => {
    const r = ids(q);
    expect(r[0]).toBe("M005");
    expect(mod("M005").page).toBe(19);
  });

  it("0x77 finds the BME280 through its address option, with the condition", () => {
    const out = engineFor().search("0x77", { lang: "en" });
    const hit = out.hits.find((h) => h.id === "M005");
    expect(hit).toBeDefined();
    expect(hit!.why.some((w) => w.k === "addr" && /SDO/.test(w.v))).toBe(true);
  });

  it.each([
    ["The lights turn off while I sit at my desk", "en"],
    ["Ülök az íróasztalnál, mégis lekapcsol a lámpa", "hu"],
  ] as const)("“%s” ranks static presence sensors first", (q, lang) => {
    const out = engineFor().search(q, { lang });
    expect(out.task?.id).toBe("presence-lighting");
    const top = out.hits.slice(0, 3).map((h) => mod(h.id));
    for (const m of top) expect(m.q).toContain("presence-static");
    const pir = out.hits.findIndex((h) => mod(h.id).q.includes("motion") && !mod(h.id).q.includes("presence-static"));
    if (pir >= 0) expect(pir).toBeGreaterThanOrEqual(3);
  });

  it("“valódi CO2” returns only direct CO₂ measurement and explains eCO₂", () => {
    for (const q of ["valódi CO2", "true CO2", "valodi co2"]) {
      const out = engineFor().search(q, { lang: "hu" });
      expect(out.hits.length).toBeGreaterThan(0);
      for (const h of out.hits) expect(mod(h.id).q).toContain("co2");
      expect(out.notes.length).toBeGreaterThan(0);
      expect(out.hits.map((h) => h.id)).not.toContain(engineFor().cat.modules.find((m) => m.q.includes("eco2") && !m.q.includes("co2"))?.id);
    }
  });

  it("separates supply voltage from logic level and never treats unknown as a match", () => {
    const logic = engineFor().search("5V logic", { lang: "en" });
    expect(logic.chips.some((c) => c.group === "logic" && c.key === "5")).toBe(true);
    for (const h of logic.hits) expect(mod(h.id).logic).toBe("5");
    expect(logic.unknownExcluded).toBeGreaterThan(0);
    const supply = engineFor().search("5 V supply", { lang: "en" });
    expect(supply.chips.some((c) => c.group === "supply")).toBe(true);
    const hu = engineFor().search("3,3 V tápról", { lang: "hu" });
    expect(hu.chips.some((c) => c.group === "supply" && c.key === "3.3")).toBe(true);
  });

  it("keeps motion and static presence apart", () => {
    const motion = engineFor().search("motion", { lang: "en" });
    expect(motion.chips.some((c) => c.key === "motion")).toBe(true);
    expect(motion.chips.some((c) => c.key === "presence-static")).toBe(false);
  });

  it("chips can be removed", () => {
    const a = engineFor().search("humidity I2C", { lang: "en" });
    const b = engineFor().search("humidity I2C", { lang: "en", ignore: ["bus:i2c"] });
    expect(b.hits.length).toBeGreaterThanOrEqual(a.hits.length);
    expect(b.chips.some((c) => c.group === "bus")).toBe(false);
  });

  it("suggests corrections for typos without merging part numbers", () => {
    const out = engineFor().search("humidty", { lang: "en" });
    expect(out.hits).toHaveLength(0);
    expect(out.suggestions).toContain("humidity");
    expect(engineFor().search("páratartlom", { lang: "hu" }).suggestions[0]).toBe("paratartalom");
    expect(ids("SHT40")[0]).toBe("M001");
    expect(ids("SHT31")[0]).not.toBe("M001");
  });

  it("handles subscripts and decimal commas", () => {
    expect(ids("CO₂").length).toBeGreaterThan(0);
    expect(ids("CO₂")).toEqual(ids("CO2"));
  });

  it.each([
    ["water leak", "vízszivárgás"],
    ["distance", "távolság"],
    ["current", "áramérzékelő"],
    ["static presence", "álló jelenlét"],
    ["true CO2", "valódi CO2"],
    ["soil moisture", "talajnedvesség"],
  ])("EN “%s” and HU “%s” lead to the same modules", (en, hu) => {
    const a = ids(en, "en");
    expect(a.length).toBeGreaterThan(0);
    expect(ids(hu, "hu").slice(0, 4)).toEqual(a.slice(0, 4));
    expect(ids(hu, "en").slice(0, 4)).toEqual(a.slice(0, 4));
  });
});
