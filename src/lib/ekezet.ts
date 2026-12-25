/** Kisbetű, ékezet nélkül: „Páratartalom” → „paratartalom”, „CO₂” → „co2”. */
export const ekezetNelkul = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** A kereshető szavak egyszer, sorrendben. */
export const keresoSzoveg = (s: string) => [...new Set(ekezetNelkul(s).split(/[^a-z0-9.]+/).filter((w) => w.length > 1))].join(" ");

export type Talalat = { t: string; u: string; n: string; a: string; s: string; k: string };

/** Minden beírt szónak egyeznie kell egy szó elejével; a név számít a legtöbbet, aztán az egysoros leírás. */
export function keres(index: Talalat[], kerdes: string, db = 8): Talalat[] {
  const szavak = ekezetNelkul(kerdes).split(/[^a-z0-9.]+/).filter(Boolean);
  if (!szavak.length) return [];
  const egybe = szavak.join("");
  return index
    .map((e, i) => {
      const n = ekezetNelkul(e.n), a = ekezetNelkul(e.a);
      const eleje = (sz: string, w: string) => sz.split(/[^a-z0-9.]+/).some((x) => x.startsWith(w));
      let pont = 0;
      for (const w of szavak) {
        if (eleje(n, w)) pont += 10;
        else if (eleje(e.s, w)) pont += 6;
        else if (eleje(a, w)) pont += 5;
        else if (eleje(e.k, w)) pont += 3;
        else if (w.length > 3 && (n + " " + a + " " + e.s + " " + e.k).includes(w)) pont += 1;
        else { pont = 0; break; }
      }
      // „ld 2410” és „ld2410” ugyanaz
      if (!pont && egybe.length > 2 && n.replace(/[^a-z0-9]/g, "").includes(egybe.replace(/\./g, ""))) pont = 8;
      return { e, pont, i };
    })
    .filter((x) => x.pont > 0)
    .sort((x, y) => y.pont - x.pont || x.i - y.i)
    .slice(0, db)
    .map((x) => x.e);
}
