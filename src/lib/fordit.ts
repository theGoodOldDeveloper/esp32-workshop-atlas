// Az angol oldal adata: a magyar adat, a Dokumentacio/new-data/_generator/angol.json szótárával lefordítva.
// Az ellenőrzés ugyanezt futtatja végig, és megáll, ha valaminek nincs párja.
export type Szotar = {
  leiras: string; szovegek: Record<string, string>; valtozatlan: string[];
  yaml: Record<string, string>; yaml_valtozatlan: string[]; yaml_id: Record<string, string>; keresoszavak: Record<string, string>;
};

/** Ezek nem feliratok: azonosítók, fájlnevek, jelölések. */
const KIMARAD = new Set(["id", "fajl", "esp8266", "forras_url", "leiras", "abra", "chip", "tipus", "allapot", "szerep", "usb_helye", "kategoria", "csoport", "jo_panelek", "forrasok", "ellenorizve"]);
const tizedes = (s: string) => s.replace(/(\d),(?=\d)/g, "$1.");

export function fordito(sz: Szotar) {
  const hianyzik = new Set<string>(), valtozatlan = new Set(sz.valtozatlan), yamlMarad = new Set(sz.yaml_valtozatlan);

  function t(s: string): string {
    if (Object.hasOwn(sz.szovegek, s)) return sz.szovegek[s]!;
    if (s === "" || s === "–") return s;
    if (valtozatlan.has(s) || !/\p{L}/u.test(s)) return tizedes(s);
    let m = s.match(/^(.+) részletes lábkiosztás \(angol\)$/);
    if (m) return `${t(m[1]!)} detailed pinout`;
    if (s.includes("; ")) return s.split("; ").map(t).join("; ");
    if ((m = s.match(/^(GPIO\d+|A0): (.+)$/))) return `${m[1]}: ${t(m[2]!)}`;
    if ((m = s.match(/^kell hozzá: (.+)$/))) return `also needed: ${t(m[1]!)}`;
    hianyzik.add(s);
    return s;
  }

  function mely<T>(o: T): T {
    if (typeof o === "string") return t(o) as T;
    if (Array.isArray(o)) return o.map(mely) as T;
    if (o === null || typeof o !== "object") return o;
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v] as const).map(([k, v]) =>
      KIMARAD.has(k) ? [k, v] : k === "ajanlott_labak" ? [k, Object.fromEntries(Object.entries(v as object).map(([n, g]) => [t(n), g]))] : [k, mely(v)])) as T;
  }

  /** A példákban csak a nevek és a belső azonosítók változnak, a lábak és a beállítások nem. */
  function yaml(y: string): string {
    const nev = (n: string) => { if (Object.hasOwn(sz.yaml, n)) return sz.yaml[n]!; if (!yamlMarad.has(n)) hianyzik.add(`YAML: ${n}`); return n; };
    return y
      .replace(/^(\s*(?:- )?name: )"([^"\n]+)"$/gm, (_, e: string, n: string) => `${e}"${nev(n)}"`)
      .replace(/"([^"\n]+)"/g, (e, n: string) => (Object.hasOwn(sz.yaml, n) ? `"${sz.yaml[n]}"` : e))
      .replace(/^(\s*(?:- )?name: )([^"\s][^"\n]*)$/gm, (_, e: string, n: string) => e + nev(n))
      .replace(/\b[a-z_]+\b/g, (w) => (Object.hasOwn(sz.yaml_id, w) ? sz.yaml_id[w]! : w))
      .replace(/^.*[áéíóöőúüű].*$/gim, (s) => { hianyzik.add(`YAML: ${s.trim()}`); return s; });
  }
  return { t, mely, yaml, hianyzik };
}

const szamok = (s: string) => [...tizedes(s.replace(/(?<=\b[1-9]\d{0,2})[ ,](?=\d{3}\b)/g, "")).matchAll(/\d+(?:\.\d+)*/g)].map((m) => m[0]).sort().join(" ");
/** Fordításkor könnyű elírni egy számot vagy lábat: a két szöveg számai egyezzenek. */
export const elteroSzamok = (sz: Szotar) => Object.entries(sz.szovegek).filter(([h, a]) => szamok(h) !== szamok(a));
