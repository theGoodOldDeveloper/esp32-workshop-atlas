// A kész out/ mappa ellenőrzése: minden belső hivatkozás, horgony, kép és szkript létezik-e. npm run linkek
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { ut as cimUt, NYELVEK } from "../src/lib/ut.ts";

const OUT = resolve("out");
const fajlok = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? fajlok(join(d, e.name)) : [join(d, e.name)]));
const html = fajlok(OUT).filter((f) => f.endsWith(".html"));
const fajl = (u: string) => u.slice(1);
const letezik = new Map<string, string | null>();
const celja = (u: string) => {
  if (!letezik.has(u)) letezik.set(u, [fajl(u), `${fajl(u)}.html`].map((x) => join(OUT, x)).find((x) => existsSync(x) && statSync(x).isFile()) ?? null);
  return letezik.get(u)!;
};
const idk = new Map<string, Set<string>>();
const horgonyok = (f: string) => { if (!idk.has(f)) idk.set(f, new Set([...readFileSync(f, "utf8").matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!))); return idk.get(f)!; };

const hibak = new Set<string>();
const kivul = new Set<string>();
let db = 0;
for (const f of html) {
  const hol = "/" + relative(OUT, f).replaceAll("\\", "/"), t = readFileSync(f, "utf8").replace(/(<script[^>]*>)[\s\S]*?<\/script>/g, "$1");
  const cimek = [...t.matchAll(/ (?:href|src)="([^"]+)"/g)].map((m) => m[1]!).concat([...t.matchAll(/ srcSet="([^"]+)"/gi)].flatMap((m) => m[1]!.split(", ").map((x) => x.split(" ")[0]!)));
  for (const c of cimek) {
    const [ut, horgony] = c.replaceAll("&amp;", "&").split("#") as [string, string?];
    if (/^https?:/.test(ut)) { kivul.add(new URL(ut).hostname); continue; }
    db++;
    const cel = ut ? celja(decodeURIComponent(ut.split("?")[0]!)) : f;
    if (!cel) hibak.add(`${hol}: nincs meg: ${c}`);
    else if (horgony && !horgonyok(cel).has(horgony)) hibak.add(`${hol}: nincs ilyen horgony: ${c}`);
  }
  for (const m of t.matchAll(/<img [^>]*>/g)) if (!/ alt="[^"]+"/.test(m[0])) hibak.add(`${hol}: kép leírás nélkül`);
}
for (const ny of NYELVEK) for (const u of JSON.parse(readFileSync(join(OUT, ny === "hu" ? "kereso.json" : "search.json"), "utf8")) as { u: string }[]) {
  const [ut, h] = cimUt(ny, u.u).split("#") as [string, string?], cel = celja(ut);
  if (!cel || (h && !horgonyok(cel).has(h))) hibak.add(`kereső (${ny}): ${u.u}`);
}
console.log(`${html.length} oldal, ${db} belső hivatkozás és kép, ${kivul.size} külső webhely, ${hibak.size} hiba.`);
if (hibak.size) { console.error([...hibak].slice(0, 40).join("\n")); process.exit(1); }
