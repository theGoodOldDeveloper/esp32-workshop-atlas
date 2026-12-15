/**
 * npm run validate  [--update-lock]
 * Validates src/generated/catalog.json: translations (missing, voltage/number mismatches, stale),
 * taxonomy keys, relations, electrical consistency (supply vs rail, 5 V logic vs 3.3 V GPIO), pins.
 * Writes reports/validation-report.md and exits with 1 on errors.
 */
import fs from "node:fs";
import path from "node:path";
import { validateCatalog } from "../src/lib/build/validate";
import { ROOT } from "../src/lib/build/load";
import type { Catalog } from "../src/lib/types";
import en from "../src/i18n/en.json";
import hu from "../src/i18n/hu.json";

const catalog: Catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/catalog.json"), "utf8"));
const lockPath = path.join(ROOT, "data/curated/translation-lock.json");
const lock: Record<string, string> = fs.existsSync(lockPath) ? JSON.parse(fs.readFileSync(lockPath, "utf8")) : {};
const { findings, lock: newLock } = validateCatalog(catalog, lock);

// UI dictionaries: every key in both languages
const flat = (o: Record<string, unknown>, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`]));
const ke = new Set(flat(en));
const kh = new Set(flat(hu));
for (const k of ke) if (!kh.has(k)) findings.push({ level: "error", id: "ui", field: `hu.${k}`, message: "missing Hungarian UI string" });
for (const k of kh) if (!ke.has(k)) findings.push({ level: "error", id: "ui", field: `en.${k}`, message: "missing English UI string" });

if (process.argv.includes("--update-lock") || !fs.existsSync(lockPath)) {
  fs.writeFileSync(lockPath, JSON.stringify(newLock, null, 1) + "\n");
  console.log("translation lock written");
}
const errors = findings.filter((x) => x.level === "error");
const warnings = findings.filter((x) => x.level === "warning");
const md = [
  "# Validation report",
  "",
  `Data version \`${catalog.meta.dataVersion}\` · ${errors.length} errors · ${warnings.length} warnings`,
  "",
  "| Level | ID | Field | Message |",
  "|---|---|---|---|",
  ...findings.map((x) => `| ${x.level} | ${x.id} | ${x.field} | ${x.message.replace(/\|/g, "\\|")} |`),
  "",
].join("\n");
fs.mkdirSync(path.join(ROOT, "reports"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "reports/validation-report.md"), md);
for (const x of errors) console.error(`ERROR   ${x.id} ${x.field}: ${x.message}`);
for (const x of warnings.slice(0, 40)) console.warn(`warning ${x.id} ${x.field}: ${x.message}`);
if (warnings.length > 40) console.warn(`… ${warnings.length - 40} more warnings in reports/validation-report.md`);
console.log(`validate: ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
