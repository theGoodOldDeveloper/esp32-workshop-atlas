#!/usr/bin/env node
/**
 * After `next build`: lists the prerendered pages and static assets, writes public/precache.json and
 * public/sw.js (with a build-specific version so browsers pick up new data), and copies public/ and
 * .next/static into the standalone output. PDFs are never listed.
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEXT = path.join(ROOT, ".next");
const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => (statSync(path.join(dir, f)).isDirectory() ? walk(path.join(dir, f)) : [path.join(dir, f)])) : []);
const rel = (base, f) => f.slice(base.length).split(path.sep).join("/");

const buildId = readFileSync(path.join(NEXT, "BUILD_ID"), "utf8").trim();
const dataVersion = JSON.parse(readFileSync(path.join(ROOT, "public/data/version.json"), "utf8")).dataVersion;

// prerendered pages: .next/server/app/en/modules/M005.html → /en/modules/M005
const appDir = path.join(NEXT, "server/app");
const pages = walk(appDir)
  .filter((f) => f.endsWith(".html"))
  .map((f) => rel(appDir, f).replace(/\.html$/, "").replace(/\/index$/, ""))
  .filter((p) => /^\/(en|hu)(\/|$)/.test(p) && !p.includes("[") && !/_not-found|\/404$|\/500$/.test(p))
  .sort();

const statics = walk(path.join(NEXT, "static"))
  .map((f) => `/_next/static${rel(path.join(NEXT, "static"), f)}`)
  .filter((u) => /\.(js|css|woff2?)$/.test(u));

const CORE_PAGES = ["/en", "/hu", ...["modules", "planner", "boards", "displays", "choose", "mounting", "tasks", "esphome", "troubleshooting", "compare", "favorites", "offline", "guide", "about"].flatMap((p) => [`/en/${p}`, `/hu/${p}`])];
const core = [...new Set([...CORE_PAGES.filter((p) => pages.includes(p)), "/data/catalog.json", "/data/docs.json", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png", ...statics])];
// warm order: the publication content first (modules, guide, tasks, projects), the large research catalogue last
const prio = (p) => (/\/(modules|guide|tasks|projects|esphome|troubleshooting)\//.test(p) ? 0 : /\/(boards|displays)\//.test(p) ? 2 : 1);
const rest = pages.filter((p) => !core.includes(p)).sort((a, b) => prio(a) - prio(b) || a.localeCompare(b));
if ([...core, ...rest].some((u) => /\.pdf/i.test(u))) throw new Error("a PDF ended up in the precache list");

const version = createHash("sha256").update(`${buildId}|${dataVersion}`).digest("hex").slice(0, 12);
writeFileSync(path.join(ROOT, "public/precache.json"), JSON.stringify({ version, buildId, dataVersion, core, pages: rest }, null, 0));
const sw = readFileSync(path.join(ROOT, "scripts/sw-template.js"), "utf8").replace("__VERSION__", version);
writeFileSync(path.join(ROOT, "public/sw.js"), sw);

// standalone output needs public/ and .next/static next to server.js
const standalone = path.join(NEXT, "standalone");
if (existsSync(standalone)) {
  cpSync(path.join(ROOT, "public"), path.join(standalone, "public"), { recursive: true, filter: (src) => !/\.pdf$/i.test(src) });
  cpSync(path.join(NEXT, "static"), path.join(standalone, ".next/static"), { recursive: true });
}
console.log(`precache: ${core.length} core + ${rest.length} pages, version ${version}`);
