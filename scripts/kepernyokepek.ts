// Képernyőképek a futó oldalról: node scripts/kepernyokepek.ts [útvonal...]
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { ut, type Nyelv } from "../src/lib/ut.ts";

const NY = (process.env.NYELV ?? "hu") as Nyelv; // NYELV=en: ugyanazok az oldalak angolul
const ALAP = process.env.ALAP ?? "http://localhost:4173";
const utak = process.argv.slice(2).length ? process.argv.slice(2) : ["/", "/panelek/esp32-devkit", "/kijelzok/cyd-2432s028", "/erzekelok/ld2410", "/bekotes/esp32-c3-supermini/hc-sr04"];
const MERETEK = [["asztali", 1280, 900], ["telefon", 360, 780]] as const;
mkdirSync("kepernyokepek", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
for (const [nev, width, height] of MERETEK) {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: nev === "telefon" ? 2 : 1, isMobile: nev === "telefon", hasTouch: nev === "telefon", colorScheme: process.env.SOTET ? "dark" : "light", locale: NY });
  await c.addInitScript((t) => localStorage.setItem("atlas.theme", t), process.env.SOTET ? "dark" : "light");
  const p = await c.newPage();
  p.on("console", (m) => m.type() === "error" && console.log("KONZOL", nev, p.url(), m.text()));
  p.on("pageerror", (e) => console.log("HIBA", nev, p.url(), e.message));
  for (const u of utak) {
    await p.goto(ALAP + ut(NY, u), { waitUntil: "networkidle" });
    await p.evaluate(async () => { for (const i of document.images) i.loading = "eager"; await Promise.all([...document.images].filter((i) => i.offsetParent).map((i) => i.decode().catch(() => {}))); });
    const tul = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (tul > 0) console.log("OLDALIRÁNYÚ GÖRGETÉS", nev, u, tul);
    const f = `kepernyokepek/${u === "/" ? "kezdolap" : u.slice(1).replaceAll("/", "_")}-${nev}${process.env.SOTET ? "-sotet" : ""}${NY === "en" ? "-en" : ""}.png`;
    await p.screenshot({ path: f, fullPage: true });
    console.log(f);
  }
  await c.close();
}
await b.close();
