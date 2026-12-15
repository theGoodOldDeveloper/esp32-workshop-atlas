import { describe, expect, it } from "vitest";
import { validateCatalog, numbersIn, voltagesIn } from "@/lib/build/validate";
import { catalog, clone } from "./helpers";

describe("validation", () => {
  it("the shipped catalog has no errors", () => {
    const { findings } = validateCatalog(catalog());
    expect(findings.filter((f) => f.level === "error")).toEqual([]);
  });

  it("a missing English caution names the ID and field", () => {
    const c = clone(catalog());
    c.modules.find((m) => m.id === "M005")!.text.caution.en = "";
    const errs = validateCatalog(c).findings.filter((f) => f.level === "error");
    expect(errs).toContainEqual(expect.objectContaining({ id: "M005", field: "text.caution.en" }));
  });

  it("5 V in one language and 3.3 V in the other is an error naming ID and field", () => {
    const c = clone(catalog());
    const m = c.modules.find((x) => x.id === "M001")!;
    m.text.caution.en = "Power it from 5 V only.";
    m.text.caution.hu = "Csak 3,3 V-ról tápláld.";
    const errs = validateCatalog(c).findings.filter((f) => f.level === "error" && f.id === "M001");
    expect(errs.some((f) => f.field.startsWith("text.caution"))).toBe(true);
  });

  it("a 5 V-logic module output wired straight to a GPIO is an error", () => {
    const c = clone(catalog());
    const m = c.modules.find((x) => x.id === "M005")!;
    m.logic = "5";
    const errs = validateCatalog(c).findings.filter((f) => f.level === "error" && f.id === "M005");
    expect(errs.length).toBeGreaterThan(0);
  });

  it("parses numbers and voltages in both notations", () => {
    expect(numbersIn("3,3 V és 4k7")).toEqual(expect.arrayContaining(["3.3", "4.7"]));
    expect(voltagesIn("SHT45 változat, 3,3 V")).toEqual(["3.3"]);
    expect(voltagesIn("GPIO14 vagy 5V")).toEqual(["5"]);
  });
});
