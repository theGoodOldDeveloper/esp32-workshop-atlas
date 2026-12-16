import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCatalog } from "@/lib/build/catalog";
import { loadInputs } from "@/lib/build/load";
import { boardDoc, displayDoc, hwApply, hwFromParams, hwSearch, hwToParams, pocket, DISPLAY_FACETS } from "@/lib/hw";
import { matchAnswers } from "@/lib/answers";
import { mergeEd2Pages } from "@/lib/build/guide";
import { catalog } from "./helpers";

const c = catalog();
const docs = [...c.boards.map(boardDoc), ...c.displays.map(displayDoc)];
const codes = (q: string, n = 5) => hwSearch(docs, q, n).map((h) => h.doc.code ?? h.doc.id);

describe("edition 2 merge", () => {
  it("keeps the B/D/X codes unique and stable", () => {
    const boardCodes = c.boards.filter((b) => b.code?.startsWith("B")).map((b) => b.code);
    expect(new Set(boardCodes).size).toBe(boardCodes.length);
    expect(boardCodes).toEqual(expect.arrayContaining(Array.from({ length: 24 }, (_, i) => `B${201 + i}`)));
    const dCodes = new Set(c.displays.map((d) => d.code).filter(Boolean));
    for (let i = 1; i <= 24; i++) expect(dCodes.has(`D${String(i).padStart(3, "0")}`)).toBe(true);
  });

  it("splits D001–D003 into XIAO SKUs that keep the D code; the nRF52840 one is not an ESP32", () => {
    for (const code of ["D001", "D002", "D003"]) {
      const skus = c.displays.filter((d) => d.code === code);
      expect(skus).toHaveLength(2);
      expect(skus.some((d) => d.id.endsWith("-xiao-esp32s3-plus") && d.family === "esp32-s3")).toBe(true);
      expect(skus.find((d) => d.id.endsWith("nrf52840-plus"))!.family).toBeNull();
    }
  });

  it("D009 and D010 are separate devices; D012, D013 and D015 are distinct", () => {
    const id = (code: string) => c.displays.filter((d) => d.code === code).map((d) => d.id);
    expect(id("D009")).not.toEqual(id("D010"));
    expect(new Set([...id("D012"), ...id("D013"), ...id("D015")]).size).toBe(3);
  });

  it("never claims tested touch; an unknown display profile stays null", () => {
    expect(c.displays.every((d) => d.touchTested === false)).toBe(true);
    expect(c.displays.some((d) => d.displayProfile === null)).toBe(true);
  });

  it("re-import is idempotent: no duplicate ids anywhere", () => {
    const again = buildCatalog(loadInputs());
    expect(JSON.stringify(again)).toBe(JSON.stringify(c));
    for (const list of [c.boards, c.modules, c.displays]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("guide: edition-2 pages 65–138 replace the old tail, index from p. 130, no internal markers", () => {
    const raw = loadInputs();
    const ed2 = { en: JSON.parse(fs.readFileSync("data/source/pages-ed2.en.json", "utf8")), hu: JSON.parse(fs.readFileSync("data/source/pages-ed2.hu.json", "utf8")) };
    const pages = mergeEd2Pages(raw.chapters, ed2);
    for (const lang of ["en", "hu"] as const) {
      expect(pages[lang].map((p) => p.page)).toEqual(Array.from({ length: 138 }, (_, i) => i + 1));
      expect(pages[lang][129].sections[0].blocks.every((b) => b.type === "index")).toBe(true);
      expect(JSON.stringify(pages[lang])).not.toMatch(/"C-[A-Z0-9-]+ \/ /);
    }
  });
});

describe("hardware search regressions", () => {
  it.each([
    ["XIAO 1.47-inch round touch", "D003"],
    ["1,47 érintő", "D003"],
    ["4B", "B203"],
    ["POE2", "B216"],
    ["8DI", "X019"],
    ["reTerminal E1001", "B212"],
    ["B201", "B201"],
  ])("%s → %s first", (q, code) => {
    expect(codes(q)[0]).toBe(code);
  });

  it("5 col 1024x600 → only D010", () => {
    expect(codes("5 col 1024x600", 20)).toEqual(["D010"]);
  });

  it("7B → D013 and D015", () => {
    expect(codes("7B", 2).sort()).toEqual(["D013", "D015"]);
  });

  it("4 → the 4-inch D006 first", () => {
    expect(codes("4")[0]).toBe("D006");
  });
});

describe("display filters", () => {
  const ds = c.displays;
  const keys = Object.keys(DISPLAY_FACETS);
  it("round-trips through URL params, unknown toggle included", () => {
    const st = hwFromParams(new URLSearchParams("touch=capacitive&psram=yes&unk=1&q=7"), keys);
    expect(st.unknown).toBe(true);
    expect(hwFromParams(hwToParams(st, new URLSearchParams(), keys), keys)).toEqual(st);
  });

  it("the unknown toggle only widens the result", () => {
    const strict = hwApply(ds, DISPLAY_FACETS, hwFromParams(new URLSearchParams("psram=yes"), keys));
    const loose = hwApply(ds, DISPLAY_FACETS, hwFromParams(new URLSearchParams("psram=yes&unk=1"), keys));
    expect(strict.length).toBeGreaterThan(0);
    expect(loose.length).toBeGreaterThanOrEqual(strict.length);
    expect(strict.every((d) => loose.includes(d))).toBe(true);
  });
});

describe("mounting gap calculator", () => {
  it("192.96 × 110.76 with 0.30 mm per side gives 193.56 × 111.36", () => {
    expect(pocket([192.96, 110.76], 0.3)).toEqual([193.56, 111.36]);
  });
  it("zero gap returns the outline", () => {
    expect(pocket([50, 40], 0)).toEqual([50, 40]);
  });
});

describe("task chooser answers", () => {
  it("six answers, every YAML validated, every pick resolvable", () => {
    expect(c.answers.map((a) => a.id)).toEqual(["A1", "A2", "A3", "A4", "A5", "A6"]);
    expect(c.answers.every((a) => a.validation?.ok)).toBe(true);
  });

  it.each([
    ["7 colos érintős fali panel", "A1"],
    ["7-inch touch wall panel", "A1"],
    ["elemes ESP32", "A2"],
    ["battery powered ESP32", "A2"],
    ["tartály vízszint", "A3"],
    ["water tank level", "A3"],
    ["Ethernet PoE", "A4"],
    ["helyi hangasszisztens", "A5"],
    ["local voice assistant", "A5"],
    ["filament páratartalom", "A6"],
    ["filament humidity", "A6"],
  ])("%s → %s", (q, id) => {
    expect(matchAnswers(c.answers, q)[0]?.answer.id).toBe(id);
  });

  it("an unrelated question gets no worked answer", () => {
    expect(matchAnswers(c.answers, "kávéfőző időzítő")).toEqual([]);
  });
});
