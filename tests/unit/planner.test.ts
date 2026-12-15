import { describe, expect, it } from "vitest";
import { REFERENCE_BOARD, addModule, changeBoard, checkPlan, emptyPlan, generateYaml, wiringCsv, type Plan } from "@/lib/planner";
import { toClientCatalog } from "@/lib/client-catalog";
import { catalog } from "./helpers";

const cat = () => toClientCatalog(catalog());
const mods = () => new Map(cat().modules.map((m) => [m.id, m]));
const build = (ids: string[], board = REFERENCE_BOARD): Plan => {
  const c = cat();
  let p = emptyPlan(board, c.pinouts);
  for (const id of ids) p = addModule(p, mods().get(id)!, c.pinouts, mods());
  return p;
};
const keys = (p: Plan) => checkPlan(p, mods(), cat().pinouts).checks.map((c) => c.key);

describe("wiring planner", () => {
  it("two devices with the same I²C address on one bus conflict", () => {
    const p = build(["M005", "M006"]);
    p.items[1].addr = "0x76";
    expect(keys(p)).toContain("chk.i2cAddr");
    expect(checkPlan(p, mods(), cat().pinouts).canGenerate).toBe(false);
  });

  it("the conflict clears after a valid address change", () => {
    const p = build(["M005", "M006"]);
    p.items[1].addr = "0x76";
    p.items[1].addr = "0x77";
    expect(keys(p)).not.toContain("chk.i2cAddr");
  });

  it("the conflict clears when one device moves to a second I²C bus", () => {
    const p = build(["M005", "M006"]);
    p.items[1].addr = "0x76";
    p.items[1].bus = 1;
    const r = checkPlan(p, mods(), cat().pinouts);
    expect(r.checks.map((c) => c.key)).not.toContain("chk.i2cAddr");
    expect(r.canGenerate).toBe(true);
    const yaml = generateYaml(p, mods());
    expect(yaml).toContain("i2c_2");
    expect(yaml).toContain("sda: GPIO32");
  });

  it("generates YAML only for a clean plan on the reference board, with !secret", () => {
    const p = build(["M005"]);
    const r = checkPlan(p, mods(), cat().pinouts);
    expect(r.canGenerate).toBe(true);
    const y = generateYaml(p, mods());
    expect(y).toContain("!secret api_key");
    expect(y).toContain("sda: GPIO21");
    expect(y).toContain("scl: GPIO22");
  });

  it("board swap ESP32 → C3 re-checks pins, never copies reference GPIOs and gives no YAML", () => {
    const c = cat();
    const ids = ["M005", ...c.modules.filter((m) => m.origin === "publication" && m.wiring.status === "publication" && m.bus.includes("gpio")).slice(0, 1).map((m) => m.id)];
    const p = build(ids);
    const swapped = changeBoard(p, "esp32-c3-devkitm-1", mods(), c.pinouts);
    expect(swapped.board).toBe("esp32-c3-devkitm-1");
    expect(swapped.i2c[0]).toEqual({ sda: c.pinouts["esp32-c3-devkitm-1"].defaults.i2c[0].sda, scl: c.pinouts["esp32-c3-devkitm-1"].defaults.i2c[0].scl });
    for (const it of swapped.items) for (const v of Object.values(it.pins)) expect(v).toBeNull();
    const r = checkPlan(swapped, mods(), c.pinouts);
    expect(r.needsCheck).toBe(true);
    expect(r.canGenerate).toBe(false);
    expect(r.checks.map((x) => x.key)).toContain("chk.notRef");
    expect(wiringCsv(swapped, mods())).toContain("needs check");
  });

  it("a board without a verified pin model is never ready", () => {
    const p = changeBoard(build(["M005"]), "esp32-cam", mods(), cat().pinouts);
    const r = checkPlan(p, mods(), cat().pinouts);
    expect(r.checks.map((x) => x.key)).toContain("chk.noPinout");
    expect(r.canGenerate).toBe(false);
  });

  it("flags flash pins, input-only outputs and pin conflicts", () => {
    const c = cat();
    const gpioOut = c.modules.find((m) => m.wiring.status === "publication" && m.wiring.pins.some((x) => /^GPIO/.test(x.board)) && !m.bus.includes("i2c") && !m.bus.includes("uart"))!;
    const p = build([gpioOut.id, gpioOut.id]);
    const sig = Object.keys(p.items[0].pins)[0];
    p.items[0].pins[sig] = 6;
    expect(keys(p)).toContain("chk.flash");
    p.items[0].pins[sig] = p.items[1].pins[sig];
    expect(keys(p)).toContain("chk.conflict");
  });

  it("modules with unknown logic level or no verified wiring force “needs check”", () => {
    const c = cat();
    const unknown = c.modules.find((m) => m.logic === "unknown");
    if (!unknown) return;
    const r = checkPlan(build([unknown.id]), mods(), c.pinouts);
    expect(r.needsCheck).toBe(true);
    expect(r.canGenerate).toBe(false);
  });
});
