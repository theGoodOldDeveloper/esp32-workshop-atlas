import { describe, expect, it } from "vitest";
import en from "@/i18n/en.json";
import hu from "@/i18n/hu.json";
import { fmtNum, fmtVal, negotiate, parseAcceptLanguage, t } from "@/lib/i18n";

describe("language negotiation", () => {
  it("first visit: hu-HU → hu, en-US → en, fr-FR only → en", () => {
    expect(negotiate("hu-HU,hu;q=0.9,en-US;q=0.8,en;q=0.7")).toBe("hu");
    expect(negotiate("en-US,en;q=0.9")).toBe("en");
    expect(negotiate("fr-FR,fr;q=0.9")).toBe("en");
    expect(negotiate(null)).toBe("en");
  });
  it("respects q-weights, not just order", () => {
    expect(negotiate("en;q=0.4, hu;q=0.9")).toBe("hu");
    expect(negotiate("de-DE, hu;q=0.2, en;q=0.6")).toBe("en");
    expect(parseAcceptLanguage("fr;q=0, hu")).toEqual(["hu"]);
  });
  it("a saved manual choice wins over the browser", () => {
    expect(negotiate("hu-HU", "en")).toBe("en");
    expect(negotiate("en-US", "hu")).toBe("hu");
    expect(negotiate("en-US", "de")).toBe("en");
  });
});

describe("dictionaries", () => {
  it("have identical keys and no empty strings", () => {
    expect(Object.keys(hu).sort()).toEqual(Object.keys(en).sort());
    for (const [k, v] of [...Object.entries(en), ...Object.entries(hu)]) expect(v.trim(), k).not.toBe("");
  });
  it("keep the same placeholders in both languages", () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(en) as (keyof typeof en)[]) expect(ph((hu as Record<string, string>)[k]), k).toBe(ph(en[k]));
  });
  it("formats decimals per locale", () => {
    expect(fmtNum("hu", 3.3)).toBe("3,3");
    expect(fmtNum("en", 3.3)).toBe("3.3");
    expect(fmtVal("hu", [3.3, 5], "V")).toBe("3,3–5 V"); // non-breaking space before the unit
    expect(t("hu", "search.results", { n: 9 })).toBe("9 modul");
  });
  it("uses the required navigation and PDF button labels", () => {
    expect([hu["nav.tasks"], hu["nav.boards"], hu["nav.modules"], hu["nav.planner"], hu["nav.esphome"], hu["nav.troubleshooting"]]).toEqual([
      "Feladatok",
      "ESP32-panelek",
      "Szenzorok és modulok",
      "Bekötéstervező",
      "ESPHome-példák",
      "Hibakeresés",
    ]);
    expect(en["pdf.button"]).toBe("Get both PDFs");
    expect(hu["pdf.button"]).toBe("Kérem mindkét PDF-et");
    expect(en["pdf.note"]).toMatch(/one e-mail/i);
    expect(hu["pdf.note"]).toMatch(/egy e-mailben/i);
  });
});
