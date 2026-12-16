/**
 * Device statistics and the missing-data list of the catalog (Hungarian, for the maintainer).
 *   npm run report  → docs/STATISZTIKA-ES-HIANYOK.md
 * Reads only src/generated/catalog.json (run `npm run import` first).
 */
import fs from "node:fs";
import path from "node:path";
import type { Catalog } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const c = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/catalog.json"), "utf8")) as Catalog;
const NL = String.fromCharCode(10);

const tally = <T>(xs: T[], key: (x: T) => string | null | undefined) => {
  const m = new Map<string, number>();
  for (const x of xs) {
    const k = key(x) ?? "ismeretlen";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const table = (head: [string, string], rows: [string, number][]) => [`| ${head[0]} | ${head[1]} |`, "|---|---:|", ...rows.map(([k, v]) => `| ${k} | ${v} |`)].join(NL);
const fam = (id: string | null) => c.families.find((f) => f.id === id)?.name ?? id ?? "ismeretlen";
const label = (x: { code?: string | null; id: string; name: string }) => (x.code ? `${x.code} ${x.name}` : x.name);
const list = (title: string, xs: { code?: string | null; id: string; name: string }[], why: string) =>
  `### ${title} (${xs.length})${NL}${NL}${why}${NL}${NL}${xs.length ? xs.map((x) => `- ${label(x)} (\`${x.id}\`)`).join(NL) : "- nincs"}`;

const boards = c.boards;
const displays = c.displays;
const lines = [
  "# Eszközstatisztika és hiányzó adatok",
  "",
  `Adatverzió: \`${c.meta.dataVersion}\` · generálva: ${c.meta.generated} · \`npm run report\``,
  "",
  "A lista azt mutatja, mi hiányzik a rekordokból. A hiányzó értéket a weboldal „ismeretlen”-ként jeleníti meg, sosem nullaként. Pótlás: a kutatási fájlba (`data/boards/catalog/*.json`) írd be forrással, majd `npm run intake -- --approve <id>` és `npm run import`.",
  "",
  "## Összesítés",
  "",
  table(["Rekordtípus", "Darab"], Object.entries(c.meta.counts) as [string, number][]),
  "",
  "## Panelek lapkacsalád szerint",
  "",
  table(["Lapkacsalád", "Panel"], tally(boards, (b) => fam(b.family))),
  "",
  "## Panelek gyártó szerint",
  "",
  table(["Gyártó", "Panel"], tally(boards, (b) => b.vendor)),
  "",
  "## Kijelzők típus és méret szerint",
  "",
  table(["Típus", "Kijelző"], tally(displays, (d) => d.kind)),
  "",
  table(["Átló", "Kijelző"], tally(displays, (d) => (d.inch ? `${d.inch}″` : null))),
  "",
  "## Modulok kategória szerint",
  "",
  table(["Kategória", "Modul"], tally(c.modules, (m) => (c.taxonomy.categories as Record<string, { hu: string }>)[m.category]?.hu ?? m.category)),
  "",
  "## Hiányzó adatok",
  "",
  list("Panel ESPHome-panelazonosító nélkül", boards.filter((b) => !b.esphome?.board), "Ezeknél nincs igazolt `esp32: board:` érték; a YAML-be a lapkacsalád általános boardja kerül, ellenőrizd a flash- és PSRAM-beállítást."),
  "",
  list("Panel méret nélkül", boards.filter((b) => !b.dimsMm), "Házat ezekhez csak tolómérős mérés után tervezz."),
  "",
  list("Panel kapcsolási rajz nélkül", boards.filter((b) => !b.links?.schematic), "Bekötési tanácsot ezekhez nem adunk ellenőrzött kapcsolási rajz nélkül."),
  "",
  list("Panel szabad licencű fotó nélkül", boards.filter((b) => !b.photo), "A termékfotót csak linkeljük a gyártó oldalára (nem igazolt licenc → nem töltjük fel)."),
  "",
  list("Kijelző azonosított kijelzőprofil nélkül", displays.filter((d) => d.displayProfile === null), "A `displayProfile: null` azt jelenti: nincs azonosítva. Ne találgass modellt; a gyártói ESPHome-példát vagy a kapcsolási rajzot nézd meg."),
  "",
  list("Kijelző külméret nélkül", displays.filter((d) => !(d.mech?.bodyMm ?? d.outlineMm)), "A beépítési kalkulátor ezekhez nem ad kiindulóértéket."),
  "",
  list("Kijelző furatkiosztás nélkül", displays.filter((d) => !d.mech?.holes?.length), "Csavarozott rögzítéshez mérd le a furatokat."),
  "",
  `### Érintés (${displays.filter((d) => d.touch).length})`,
  "",
  "Egyik kijelző érintését sem teszteltük hardveren (`touchTested: false`).",
  "",
];
const out = path.join(ROOT, "docs", "STATISZTIKA-ES-HIANYOK.md");
fs.writeFileSync(out, lines.join(NL) + NL);
console.log(`report: ${path.relative(ROOT, out)}`);
