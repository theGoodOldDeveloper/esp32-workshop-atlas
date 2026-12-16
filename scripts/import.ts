/**
 * npm run import
 * Merges the untouched publication JSON (data/source), the curated overlays (data/curated),
 * research records (data/research), boards, tasks, projects and the ESPHome validation evidence
 * into src/generated/*.json and public/data/*.json, and writes a diff report to reports/.
 * Idempotent and order-independent; never writes into data/.
 */
import fs from "node:fs";
import path from "node:path";
import { buildCatalog, diffCatalogs, ImportError, ed2Report } from "../src/lib/build/catalog";
import { buildGuide, buildSearchDocs, mergeEd2Pages } from "../src/lib/build/guide";
import { loadGuideInputs, loadInputs, ROOT } from "../src/lib/build/load";
import type { Catalog } from "../src/lib/types";
import { toClientCatalog } from "../src/lib/client-catalog";

const out = (...p: string[]) => path.join(ROOT, ...p);
const write = (p: string, data: unknown) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const text = JSON.stringify(data) + "\n";
  const changed = !fs.existsSync(p) || fs.readFileSync(p, "utf8") !== text;
  if (changed) fs.writeFileSync(p, text);
  return { bytes: Buffer.byteLength(text), changed };
};

function main() {
  let catalog: Catalog;
  try {
    catalog = buildCatalog(loadInputs());
  } catch (e) {
    if (e instanceof ImportError) {
      console.error("IMPORT FAILED\n" + e.message);
      process.exit(1);
    }
    throw e;
  }
  const catalogPath = out("src", "generated", "catalog.json");
  const prev: Catalog | null = fs.existsSync(catalogPath) ? JSON.parse(fs.readFileSync(catalogPath, "utf8")) : null;
  const g = loadGuideInputs();
  const ed2Pages = (["en", "hu"] as const).every((l) => fs.existsSync(path.join(ROOT, "data", "source", `pages-ed2.${l}.json`)))
    ? { en: JSON.parse(fs.readFileSync(path.join(ROOT, "data", "source", "pages-ed2.en.json"), "utf8")), hu: JSON.parse(fs.readFileSync(path.join(ROOT, "data", "source", "pages-ed2.hu.json"), "utf8")) }
    : null;
  const ed2Index = (l: "en" | "hu") => {
    const f = path.join(ROOT, "data", "edition2", `index-${l}.json`);
    return fs.existsSync(f) ? Object.entries(JSON.parse(fs.readFileSync(f, "utf8")) as Record<string, number>).map(([term, page]) => ({ term, page })).sort((a, b) => a.term.localeCompare(b.term, l)) : null;
  };
  const index = { en: ed2Index("en") ?? g.index.en, hu: ed2Index("hu") ?? g.index.hu };
  const guide = buildGuide(mergeEd2Pages(loadInputs().chapters, ed2Pages), g.figures, index, catalog);
  const docs = buildSearchDocs(guide, catalog);

  const results = {
    catalog: write(catalogPath, catalog),
    guide: write(out("src", "generated", "guide.json"), guide),
    client: write(out("public", "data", "catalog.json"), toClientCatalog(catalog)),
    docs: write(out("public", "data", "docs.json"), { dataVersion: catalog.meta.dataVersion, docs }),
    version: write(out("public", "data", "version.json"), { dataVersion: catalog.meta.dataVersion, generated: catalog.meta.generated, counts: catalog.meta.counts }),
  };

  const diff = diffCatalogs(prev, catalog);
  const report = {
    dataVersion: catalog.meta.dataVersion,
    previousVersion: prev?.meta.dataVersion ?? null,
    counts: catalog.meta.counts,
    diff,
    files: Object.fromEntries(Object.entries(results).map(([k, v]) => [k, v])),
  };
  fs.mkdirSync(out("reports"), { recursive: true });
  fs.writeFileSync(out("reports", "import-report.json"), JSON.stringify(report, null, 1) + "\n");
  const md = [
    `# Import report`,
    ``,
    `- Data version: \`${catalog.meta.dataVersion}\` (previous: \`${report.previousVersion ?? "–"}\`)`,
    `- Modules: ${catalog.meta.counts.modules} (publication ${catalog.meta.counts.publicationModules}, research ${catalog.meta.counts.researchModules})`,
    `- Boards: ${catalog.meta.counts.boards} (research ${catalog.meta.counts.researchBoards}), pinouts: ${catalog.meta.counts.pinouts}, projects: ${catalog.meta.counts.projects}, examples: ${catalog.meta.counts.examples}`,
    `- Corrections: ${catalog.meta.counts.corrections}, open questions: ${catalog.meta.counts.openQuestions}`,
    ``,
    `## Diff against the previous import`,
    diff.added.length || diff.removed.length || diff.changed.length ? "" : "No changes (idempotent re-import).",
    ...(diff.added.length ? [`- Added: ${diff.added.join(", ")}`] : []),
    ...(diff.removed.length ? [`- Removed: ${diff.removed.join(", ")}`] : []),
    ...diff.changed.map((c) => `- Changed ${c.id}: ${c.fields.join(", ")}`),
    "",
  ].join("\n");
  fs.writeFileSync(out("reports", "import-diff.md"), md);
  if (ed2Report) {
    const sec = (title: string, xs: string[]) => [`## ${title} (${xs.length})`, ...xs.map((x) => `- ${x}`), ""];
    fs.writeFileSync(
      out("reports", "edition2-merge.md"),
      [
        "# Edition 2 merge",
        "",
        `Boards ${catalog.meta.counts.boards}, displays ${catalog.meta.counts.displays}, brief modules ${catalog.meta.counts.briefModules}.`,
        "",
        ...sec("Merged (publication code ← research record, duplicates)", ed2Report.merged),
        ...sec("Incomplete (publication data only)", ed2Report.incomplete),
        ...sec("Excluded or trimmed", ed2Report.excluded),
      ].join(String.fromCharCode(10)),
    );
  }
  console.log(`import ok · ${catalog.meta.dataVersion} · modules ${catalog.meta.counts.modules} (${catalog.meta.counts.publicationModules} + ${catalog.meta.counts.researchModules}) · boards ${catalog.meta.counts.boards} · docs ${docs.length}`);
  console.log(`diff: +${diff.added.length} −${diff.removed.length} ~${diff.changed.length}`);
  for (const [k, v] of Object.entries(results)) console.log(`  ${k}: ${(v.bytes / 1024).toFixed(0)} KiB${v.changed ? "" : " (unchanged)"}`);
}

main();
