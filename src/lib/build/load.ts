/** Reads every input file of the catalog from disk (Node only). */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import type { RawInputs } from "./catalog";

export const ROOT = path.resolve(__dirname, "../../..");
const D = (...p: string[]) => path.join(ROOT, "data", ...p);
const readJson = <T = unknown>(p: string): T => JSON.parse(fs.readFileSync(p, "utf8")) as T;
const sha = (p: string) => createHash("sha256").update(fs.readFileSync(p)).digest("hex");

export function loadInputs(root = ROOT): RawInputs {
  const d = (...p: string[]) => path.join(root, "data", ...p);
  const list = (dir: string, re: RegExp) => fs.readdirSync(d(dir)).filter((f) => re.test(f)).sort();
  const yamlDir = d("projects", "yaml");
  const projectYaml: Record<string, string> = {};
  for (const f of fs.readdirSync(yamlDir).filter((f) => f.endsWith(".yaml")).sort()) projectYaml[f] = fs.readFileSync(path.join(yamlDir, f), "utf8").replace(/\r\n/g, "\n");
  const validationPath = d("examples", "validation.json");
  const pinouts = readJson<Record<string, unknown>>(d("boards", "pinouts.json"));
  delete pinouts.$comment;
  return {
    sourceEn: readJson<unknown[]>(d("source", "ESP32-modules-EN.json")),
    sourceHu: readJson<unknown[]>(d("source", "ESP32-modulok.json")),
    enrichment: list("curated", /^publication-enrichment-\d+\.json$/).map((f) => readJson<Record<string, unknown>>(d("curated", f))),
    research: list("research", /\.json$/).map((f) => readJson<unknown[]>(d("research", f))),
    taxonomy: readJson(d("taxonomy.json")),
    params: readJson(d("params.json")),
    boards: readJson(d("boards", "boards.json")),
    pinouts,
    tasks: readJson(d("tasks.json")),
    projects: readJson(d("projects", "projects.json")),
    projectYaml,
    synonyms: readJson(d("synonyms.json")),
    corrections: readJson(d("curated", "corrections.json")),
    validation: fs.existsSync(validationPath) ? readJson(validationPath) : null,
    chapters: { en: readJson(d("source", "chapters.en.json")), hu: readJson(d("source", "chapters.hu.json")) },
    sourceHashes: {
      "ESP32-modules-EN.json": sha(d("source", "ESP32-modules-EN.json")),
      "ESP32-modulok.json": sha(d("source", "ESP32-modulok.json")),
    },
  };
}

export function loadGuideInputs(root = ROOT) {
  const d = (...p: string[]) => path.join(root, "data", ...p);
  return {
    figures: readJson<{ img: number; page: number; file: string; w: number; h: number; en_w: number; en_h: number }[]>(d("source", "figures.json")),
    index: { en: readJson<{ term: string; page: number }[]>(d("source", "index.en.json")), hu: readJson<{ term: string; page: number }[]>(d("source", "index.hu.json")) },
  };
}

export { D, readJson };
