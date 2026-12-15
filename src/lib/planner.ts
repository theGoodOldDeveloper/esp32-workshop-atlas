/**
 * Wiring planner rules. Pure functions over the client catalog so they are unit-testable.
 * Reference wiring (module cards) is only ever used on the reference board; on any other board
 * shared buses get that board's own verified defaults and single signals start unassigned.
 */
import type { ClientCatalog } from "./client-catalog";
import type { DictKey } from "./i18n";
import type { Pinout, PinTuple } from "./types";

type Mod = ClientCatalog["modules"][number];
export const REFERENCE_BOARD = "esp32-devkitc-v4";

export type SignalKind = "i2c-sda" | "i2c-scl" | "spi-clk" | "spi-miso" | "spi-mosi" | "uart-rx" | "uart-tx" | "onewire" | "adc" | "in" | "out";
export interface Signal {
  name: string; // module pin label (EN)
  kind: SignalKind;
  refGpio: number | null;
  cond?: string;
}

export interface PlanItem {
  uid: string;
  id: string; // module id
  bus: number; // I²C bus index
  addr: string | null;
  pins: Record<string, number | null>; // non-shared signals
}
export interface Plan {
  board: string;
  items: PlanItem[];
  i2c: { sda: number | null; scl: number | null }[];
  spi: { clk: number | null; miso: number | null; mosi: number | null };
}

export interface Check {
  level: "error" | "warning" | "info";
  key: DictKey;
  vars: Record<string, string | number>;
  uid?: string;
}

const MODULE_INPUT = /^(TRIG|DIN|DI|IN|RX|RXD|CS|SS|NSS|PWM|CTRL|EN|SIG|SET|CLK|SCK|LRCLK|WS|BCLK|DATA IN|A)$/i;
const SPI_CLK = /^(SCK|SCLK|CLK)$/i;
const SPI_MISO = /^(MISO|SO|DO|SDO|DOUT)$/i;
const SPI_MOSI = /^(MOSI|SI|SDI|DIN|SDA)$/i;
const OUTPUT_KINDS: SignalKind[] = ["out", "uart-tx", "i2c-sda", "i2c-scl", "spi-clk", "spi-mosi", "onewire"];
const SHARED: SignalKind[] = ["i2c-sda", "i2c-scl", "spi-clk", "spi-miso", "spi-mosi", "onewire"];

export function signalsOf(m: Mod): Signal[] {
  const out: Signal[] = [];
  for (const p of m.wiring.pins) {
    const g = p.board.match(/^GPIO(\d+)$/);
    if (!g) continue;
    const name = p.module.en;
    const gpio = Number(g[1]);
    let kind: SignalKind;
    if (m.bus.includes("i2c") && /^SDA$/i.test(name)) kind = "i2c-sda";
    else if (m.bus.includes("i2c") && /^SCL$/i.test(name)) kind = "i2c-scl";
    else if (m.bus.includes("spi") && SPI_CLK.test(name)) kind = "spi-clk";
    else if (m.bus.includes("spi") && SPI_MISO.test(name)) kind = "spi-miso";
    else if (m.bus.includes("spi") && SPI_MOSI.test(name)) kind = "spi-mosi";
    else if (m.bus.includes("uart") && /^(TX|TXD|TxD)$/i.test(name)) kind = "uart-rx";
    else if (m.bus.includes("uart") && /^(RX|RXD|RxD)$/i.test(name)) kind = "uart-tx";
    else if (m.bus.includes("onewire")) kind = "onewire";
    else if (m.bus.includes("adc")) kind = "adc";
    else kind = MODULE_INPUT.test(name) ? "out" : "in";
    out.push({ name, kind, refGpio: gpio, ...(p.cond ? { cond: `${p.cond.en} ${p.cond.hu}` } : {}) });
  }
  return out;
}

export const isUart = (m: Mod) => m.bus.includes("uart") && signalsOf(m).some((s) => s.kind === "uart-rx" || s.kind === "uart-tx");
const defaultAddr = (m: Mod) => m.addresses.find((a) => a.default)?.all[0] ?? m.addresses[0]?.all[0] ?? null;

export function pinMap(p: Pinout): Map<number, PinTuple> {
  const map = new Map<number, PinTuple>();
  for (const side of [p.headers.left, p.headers.right]) for (const t of side.pins) if (t[2] !== null) map.set(t[2], t);
  return map;
}

let uidCounter = 0;
export const newUid = () => `${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

export function emptyPlan(board = REFERENCE_BOARD, pinouts?: Record<string, Pinout>): Plan {
  const po = pinouts?.[board];
  const i2c = po ? po.defaults.i2c.map((b) => ({ sda: b.sda, scl: b.scl })) : [{ sda: null, scl: null }];
  const spi = po ? { clk: po.defaults.spi.clk, miso: po.defaults.spi.miso, mosi: po.defaults.spi.mosi } : { clk: null, miso: null, mosi: null };
  return { board, items: [], i2c, spi };
}

/** Pins for a newly added module on the current board. */
export function defaultPins(m: Mod, plan: Plan, pinout: Pinout | undefined, uartIndex = 0): Record<string, number | null> {
  const pins: Record<string, number | null> = {};
  const onRef = plan.board === REFERENCE_BOARD;
  for (const s of signalsOf(m)) {
    if (SHARED.includes(s.kind) && s.kind !== "onewire") continue;
    if (onRef) {
      pins[s.name] = s.refGpio;
      continue;
    }
    if (pinout && (s.kind === "uart-rx" || s.kind === "uart-tx")) {
      const u = pinout.defaults.uart[Math.min(uartIndex, pinout.defaults.uart.length - 1)] ?? pinout.defaults.uart[0];
      pins[s.name] = s.kind === "uart-rx" ? u?.rx ?? null : u?.tx ?? null;
      continue;
    }
    pins[s.name] = null; // never copy the reference GPIO to another board
  }
  return pins;
}

export function addModule(plan: Plan, m: Mod, pinouts: Record<string, Pinout>, mods?: Map<string, Mod>): Plan {
  const po = pinouts[plan.board];
  const item: PlanItem = { uid: newUid(), id: m.id, bus: 0, addr: defaultAddr(m), pins: {} };
  const uarts = mods ? plan.items.filter((it) => { const x = mods.get(it.id); return x ? isUart(x) : false; }).length : 0;
  item.pins = defaultPins(m, plan, po, uarts);
  return { ...plan, items: [...plan.items, item] };
}

export function uartIndexOf(plan: Plan, mods: Map<string, Mod>, uid: string): number {
  let n = 0;
  for (const it of plan.items) {
    if (it.uid === uid) return n;
    const m = mods.get(it.id);
    if (m && isUart(m)) n++;
  }
  return n;
}

/** Board swap: keep the module list, reset buses to the new board's defaults, re-derive pins. */
export function changeBoard(plan: Plan, board: string, mods: Map<string, Mod>, pinouts: Record<string, Pinout>): Plan {
  let next = emptyPlan(board, pinouts);
  let uarts = 0;
  for (const it of plan.items) {
    const m = mods.get(it.id);
    if (!m) continue;
    const pins = defaultPins(m, next, pinouts[board], uarts);
    if (isUart(m)) uarts++;
    next = { ...next, items: [...next.items, { ...it, bus: Math.min(it.bus, Math.max(0, next.i2c.length - 1)), pins }] };
  }
  return next;
}

export interface PlanResult {
  checks: Check[];
  needsCheck: boolean;
  canGenerate: boolean;
  rails: string[];
}

export function checkPlan(plan: Plan, mods: Map<string, Mod>, pinouts: Record<string, Pinout>): PlanResult {
  const checks: Check[] = [];
  const po = pinouts[plan.board];
  let needsCheck = false;
  if (!po) {
    checks.push({ level: "error", key: "chk.noPinout", vars: {} });
    needsCheck = true;
  }
  if (plan.board !== REFERENCE_BOARD) {
    checks.push({ level: "info", key: "chk.notRef", vars: {} });
    needsCheck = true;
  }
  const map = po ? pinMap(po) : new Map<number, PinTuple>();
  const usage = new Map<number, { label: string; kind: SignalKind; bus?: number; uid: string }[]>();
  const markUse = (gpio: number, label: string, kind: SignalKind, uid: string, bus?: number) => {
    if (!usage.has(gpio)) usage.set(gpio, []);
    usage.get(gpio)!.push({ label, kind, uid, bus });
  };
  const pinName = (g: number) => (po ? `GPIO${g}` : `GPIO${g}`);
  const rails = new Set<string>();

  const checkPin = (gpio: number, kind: SignalKind, mod: string, sig: string, uid?: string) => {
    const t = map.get(gpio);
    const pin = pinName(gpio);
    if (!t) {
      if (po) checks.push({ level: "error", key: "chk.nopin", vars: { pin }, uid });
      return;
    }
    const flags = t[5];
    if (flags.includes("flash")) checks.push({ level: "error", key: "chk.flash", vars: { pin }, uid });
    if (t[3] === "I" && OUTPUT_KINDS.includes(kind)) checks.push({ level: "error", key: "chk.inonly", vars: { pin, mod, sig }, uid });
    if (kind === "adc") {
      if (!flags.includes("adc1") && !flags.includes("adc2")) checks.push({ level: "error", key: "chk.adcNeeded", vars: { pin, mod, sig }, uid });
      else if (flags.includes("adc2")) checks.push({ level: "warning", key: "chk.adc2", vars: { pin }, uid });
    }
    if (flags.includes("strap")) checks.push({ level: "warning", key: "chk.strap", vars: { pin, mod, sig }, uid });
    if (flags.includes("usb")) checks.push({ level: "warning", key: "chk.usb", vars: { pin }, uid });
    if (flags.includes("uart0")) checks.push({ level: "warning", key: "chk.uart0", vars: { pin }, uid });
    if (flags.includes("rgb")) checks.push({ level: "warning", key: "chk.rgb", vars: { pin }, uid });
    if (flags.includes("psram")) checks.push({ level: "warning", key: "chk.psram", vars: { pin }, uid });
    if (flags.includes("wrover")) checks.push({ level: "info", key: "chk.wrover", vars: { pin }, uid });
  };

  // shared buses
  const i2cBusesUsed = new Set<number>();
  let spiUsed = false;
  let uartDevices = 0;
  for (const it of plan.items) {
    const m = mods.get(it.id);
    if (!m) continue;
    const name = `${m.id} ${m.name}`;
    // card-level electrical facts
    if (m.wiring.status === "needs-check") {
      checks.push({ level: "error", key: "chk.needsCheck", vars: { mod: name }, uid: it.uid });
      needsCheck = true;
    }
    if (m.logic === "unknown") {
      checks.push({ level: "error", key: "chk.logicUnknown", vars: { mod: name }, uid: it.uid });
      needsCheck = true;
    }
    if (m.supplyState === "unknown") {
      checks.push({ level: "warning", key: "chk.supplyUnknown", vars: { mod: name }, uid: it.uid });
      needsCheck = true;
    }
    for (const p of m.wiring.pins) if (p.board === "3V3" || p.board === "5V") rails.add(p.board);
    const vccOn3v3 = m.wiring.pins.some((p) => p.board === "3V3" && /^(VCC|VDD|VIN|\+|V\+)$/i.test(p.module.en));
    if (m.supply && m.supply.min > 3.3 && vccOn3v3) checks.push({ level: "error", key: "chk.supply5", vars: { mod: name, min: m.supply.min, max: m.supply.max }, uid: it.uid });
    const sigs = signalsOf(m);
    if (sigs.some((s) => s.kind === "uart-rx" || s.kind === "uart-tx")) uartDevices++;
    for (const s of sigs) {
      if (m.logic === "5" && ["in", "uart-rx", "adc", "i2c-sda", "spi-miso"].includes(s.kind)) {
        const shifted = /divider|level|shift|AHCT|osztó|szint|series|15k|10k/i.test(s.cond ?? "");
        if (!shifted) checks.push({ level: "error", key: "chk.logic5", vars: { mod: name, sig: s.name }, uid: it.uid });
      }
      if (s.kind === "i2c-sda" || s.kind === "i2c-scl") {
        i2cBusesUsed.add(it.bus);
        continue;
      }
      if (s.kind === "spi-clk" || s.kind === "spi-miso" || s.kind === "spi-mosi") {
        spiUsed = true;
        continue;
      }
      const g = it.pins[s.name];
      if (g === null || g === undefined) {
        checks.push({ level: "error", key: "chk.unassigned", vars: { mod: name, sig: s.name }, uid: it.uid });
        needsCheck = true;
        continue;
      }
      checkPin(g, s.kind, name, s.name, it.uid);
      markUse(g, `${m.id} ${s.name}`, s.kind, it.uid);
    }
  }
  for (const b of i2cBusesUsed) {
    const bus = plan.i2c[b];
    if (!bus || bus.sda === null || bus.scl === null) {
      checks.push({ level: "error", key: "chk.unassigned", vars: { mod: `I²C ${b + 1}`, sig: "SDA/SCL" } });
      needsCheck = true;
      continue;
    }
    checkPin(bus.sda, "i2c-sda", `I²C ${b + 1}`, "SDA");
    checkPin(bus.scl, "i2c-scl", `I²C ${b + 1}`, "SCL");
    markUse(bus.sda, `I²C ${b + 1} SDA`, "i2c-sda", `i2c${b}`, b);
    markUse(bus.scl, `I²C ${b + 1} SCL`, "i2c-scl", `i2c${b}`, b);
  }
  if (spiUsed) {
    const s = plan.spi;
    for (const [k, v] of [["spi-clk", s.clk], ["spi-miso", s.miso], ["spi-mosi", s.mosi]] as const) {
      if (v === null) {
        checks.push({ level: "error", key: "chk.unassigned", vars: { mod: "SPI", sig: k.slice(4).toUpperCase() } });
        needsCheck = true;
        continue;
      }
      checkPin(v, k, "SPI", k.slice(4).toUpperCase());
      markUse(v, `SPI ${k.slice(4).toUpperCase()}`, k, "spi");
    }
  }
  // pin conflicts
  for (const [gpio, users] of usage) {
    const distinct = users.filter((u, i) => users.findIndex((x) => x.uid === u.uid && x.label === u.label) === i);
    for (let i = 0; i < distinct.length; i++) for (let j = i + 1; j < distinct.length; j++) {
      const a = distinct[i];
      const b = distinct[j];
      const sharedOk = a.kind === b.kind && a.kind === "onewire";
      if (a.uid === b.uid && a.label === b.label) continue;
      if (!sharedOk) checks.push({ level: "error", key: "chk.conflict", vars: { pin: `GPIO${gpio}`, a: a.label, b: b.label } });
    }
  }
  // I²C address conflicts per bus
  const byBus = new Map<string, PlanItem[]>();
  for (const it of plan.items) {
    const m = mods.get(it.id);
    if (!m || !m.bus.includes("i2c") || !it.addr) continue;
    const key = `${it.bus}|${it.addr.toLowerCase()}`;
    if (!byBus.has(key)) byBus.set(key, []);
    byBus.get(key)!.push(it);
  }
  for (const [key, items] of byBus) {
    if (items.length < 2) continue;
    const [bus, addr] = key.split("|");
    const used = new Set(plan.items.filter((x) => String(x.bus) === bus && x.addr).map((x) => x.addr!.toLowerCase()));
    const opts = [...new Set(items.flatMap((it) => mods.get(it.id)!.addresses.flatMap((a) => a.all)))].filter((a) => !used.has(a));
    const a = mods.get(items[0].id)!;
    const b = mods.get(items[1].id)!;
    checks.push({ level: "error", key: "chk.i2cAddr", vars: { addr, bus: Number(bus) + 1, a: `${a.id} ${a.name}`, b: `${b.id} ${b.name}` } });
    checks.push({ level: "info", key: "chk.i2cAddrFix", vars: { opts: opts.length ? opts.join(", ") : "–" } });
  }
  if (po && uartDevices > po.resources.uartFree) checks.push({ level: "error", key: "chk.uartCount", vars: { n: uartDevices, max: po.resources.uartFree } });

  const errors = checks.some((c) => c.level === "error");
  return { checks, needsCheck, canGenerate: !needsCheck && !errors && plan.board === REFERENCE_BOARD && plan.items.length > 0, rails: [...rails].sort() };
}

const baudOf = (m: Mod): string | null => {
  for (const p of m.wiring.pins) {
    const c = p.cond?.en ?? "";
    if (/^\d{4,6}$/.test(c.trim())) return c.trim();
  }
  return null;
};

/** ESPHome configuration skeleton for a plan that passed all checks on the reference board. */
export function generateYaml(plan: Plan, mods: Map<string, Mod>, name = "atlas-plan"): string {
  const lines: string[] = [
    "substitutions:",
    `  name: ${name}`,
    `  friendly_name: ${name}`,
    "",
    "esphome:",
    "  name: ${name}",
    "  friendly_name: ${friendly_name}",
    "",
    "esp32:",
    "  variant: esp32",
    "  framework:",
    "    type: esp-idf",
    "",
    "logger:",
    "",
    "api:",
    "  encryption:",
    "    key: !secret api_key",
    "",
    "ota:",
    "  - platform: esphome",
    "    password: !secret ota_password",
    "",
    "wifi:",
    "  ssid: !secret wifi_ssid",
    "  password: !secret wifi_password",
  ];
  const items = plan.items.map((it) => ({ it, m: mods.get(it.id)! })).filter((x) => x.m);
  const i2cBuses = [...new Set(items.filter((x) => x.m.bus.includes("i2c")).map((x) => x.it.bus))].sort();
  if (i2cBuses.length) {
    lines.push("", "i2c:");
    for (const b of i2cBuses) lines.push(`  - id: i2c_${b + 1}`, `    sda: GPIO${plan.i2c[b].sda}`, `    scl: GPIO${plan.i2c[b].scl}`, "    scan: true");
  }
  if (items.some((x) => x.m.bus.includes("spi"))) lines.push("", "spi:", `  clk_pin: GPIO${plan.spi.clk}`, `  miso_pin: GPIO${plan.spi.miso}`, `  mosi_pin: GPIO${plan.spi.mosi}`);
  const uarts = items.filter((x) => signalsOf(x.m).some((s) => s.kind === "uart-rx" || s.kind === "uart-tx"));
  if (uarts.length) {
    lines.push("", "uart:");
    for (const { it, m } of uarts) {
      const sig = signalsOf(m);
      const rx = sig.find((s) => s.kind === "uart-rx");
      const tx = sig.find((s) => s.kind === "uart-tx");
      lines.push(`  - id: uart_${m.id.toLowerCase()}`);
      if (tx && it.pins[tx.name] != null) lines.push(`    tx_pin: GPIO${it.pins[tx.name]}`);
      if (rx && it.pins[rx.name] != null) lines.push(`    rx_pin: GPIO${it.pins[rx.name]}`);
      const baud = baudOf(m);
      lines.push(baud ? `    baud_rate: ${baud}` : "    baud_rate: 9600  # check the component page");
    }
  }
  const ow = items.filter((x) => x.m.bus.includes("onewire"));
  if (ow.length) {
    const pins = [...new Set(ow.map(({ it, m }) => it.pins[signalsOf(m)[0]?.name ?? ""]).filter((p): p is number => p != null))];
    lines.push("", "one_wire:");
    for (const p of pins) lines.push("  - platform: gpio", `    pin: GPIO${p}`);
  }
  lines.push("", "# Components – add the entities you need from each linked page:");
  for (const { it, m } of items) {
    const pins = Object.entries(it.pins).filter(([, v]) => v != null).map(([k, v]) => `${k}=GPIO${v}`).join(", ");
    const parts = [`${m.id} ${m.name}`, m.esphome.platforms.length ? `platform: ${m.esphome.platforms.join(" / ")}` : "", it.addr && m.bus.includes("i2c") ? `address: ${it.addr}, i2c_id: i2c_${it.bus + 1}` : "", pins];
    lines.push(`#  - ${parts.filter(Boolean).join(" · ")}`);
    if (m.sources[0]) lines.push(`#    ${m.sources[0].u}`);
  }
  return lines.join("\n") + "\n";
}

export function bomMarkdown(plan: Plan, mods: Map<string, Mod>, boardName: string, lang: "en" | "hu"): string {
  const head = lang === "hu" ? ["| Db | Tétel | Azonosító |", "|---|---|---|"] : ["| Qty | Item | ID |", "|---|---|---|"];
  const counts = new Map<string, number>();
  for (const it of plan.items) counts.set(it.id, (counts.get(it.id) ?? 0) + 1);
  const rows = [`| 1 | ${boardName} | ${plan.board} |`, ...[...counts].map(([id, n]) => `| ${n} | ${mods.get(id)?.names[lang] ?? id} | ${id} |`)];
  return [`# ${lang === "hu" ? "Anyaglista" : "Bill of materials"}`, "", ...head, ...rows, ""].join("\n");
}

export function wiringCsv(plan: Plan, mods: Map<string, Mod>): string {
  const rows = [["module_id", "module", "module_pin", "board_pin", "note"]];
  for (const it of plan.items) {
    const m = mods.get(it.id);
    if (!m) continue;
    for (const p of m.wiring.pins) {
      if (!/^GPIO/.test(p.board)) {
        if (plan.board === REFERENCE_BOARD) rows.push([m.id, m.name, p.module.en, p.board, p.cond?.en ?? ""]);
        continue;
      }
    }
    for (const s of signalsOf(m)) {
      let pin: number | null | undefined = it.pins[s.name];
      if (s.kind === "i2c-sda") pin = plan.i2c[it.bus]?.sda;
      if (s.kind === "i2c-scl") pin = plan.i2c[it.bus]?.scl;
      if (s.kind === "spi-clk") pin = plan.spi.clk;
      if (s.kind === "spi-miso") pin = plan.spi.miso;
      if (s.kind === "spi-mosi") pin = plan.spi.mosi;
      rows.push([m.id, m.name, s.name, pin != null ? `GPIO${pin}` : "", plan.board === REFERENCE_BOARD ? s.cond ?? "" : "needs check"]);
    }
  }
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n") + "\n";
}
