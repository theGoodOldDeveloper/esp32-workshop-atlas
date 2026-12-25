import type { Lab, ModulLab } from "./sema.ts";
import type { Megjegyzes } from "./megjegyzes.ts";

export type FotoAdat = {
  src: string; srcSet: string; szelesseg: number; magassag: number; felirat: string; hatter: string; kitolt: boolean;
  forras: { url: string; ki: string; licenc: string };
};

export type RajzSor = {
  modul: string;
  szerep: ModulLab["szerep"];
  szabadon?: string;
  /** Se drót, se csatlakozás: a láb üresen marad. */
  ures?: boolean;
  kozbe?: string;
  cel: { nev: string; hely: string | null; alatta: string | null; allapot: Lab["allapot"] } | null;
};
export type Rajz = {
  allapot: "jo" | "feltetellel" | "nem";
  sorok: RajzSor[];
  figyelmeztetes: Megjegyzes[];
  kell: string | null;
  usb: "fent" | "lent" | null;
};

/** Drótszínek, ugyanazok, mint a saját rajzokon. */
export const DROT: Record<NonNullable<ModulLab["szerep"]>, string> = {
  "3V3": "#d64545", "5V": "#a01c1c", GND: "var(--drot-fold)", sda: "#2f6fd0", scl: "#e0a100", rx: "#2f9e5b", tx: "#8a4fd0",
  d1: "#e07b1a", d2: "#1a9aa8", d3: "#c2408e", adc: "#6d8f1f", clk: "#e0a100", mosi: "#2f6fd0", miso: "#2f9e5b", cs: "#8a4fd0",
};
