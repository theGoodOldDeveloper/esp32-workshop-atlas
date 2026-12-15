/**
 * Internal link and asset check against a running production server.
 * Crawls every page listed in public/precache.json (both languages), collects internal
 * href/src targets and verifies that each one answers 200 (or a redirect to a 200 page).
 * Also asserts that no link points to a PDF on this site (the publication is only sent by e-mail).
 *
 *   npm run build && npm start      (another terminal)
 *   BASE_URL=http://localhost:3000 npm run check:links
 */
import fs from "node:fs";
import path from "node:path";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "public", "precache.json"), "utf8")) as { core: string[]; pages: string[] };

const pages = [...new Set([...manifest.core, ...manifest.pages].filter((u) => /^\/(en|hu)(\/|$)/.test(u)))];
const targets = new Map<string, Set<string>>(); // target -> pages linking to it
const problems: string[] = [];

const attrRe = /\s(?:href|src)="([^"]+)"/g;
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function main() {
  try { await fetch(`${BASE}/api/health`); } catch { console.error(`No server at ${BASE}. Start it with "npm start" first.`); process.exit(2); }

  await pool(pages, 8, async (p) => {
    const res = await fetch(BASE + p, { redirect: "manual" });
    if (res.status !== 200) { problems.push(`${p}: page answered ${res.status}`); return; }
    const html = await res.text();
    for (const m of html.matchAll(attrRe)) {
      const raw = decode(m[1]);
      // the publication PDFs must never be linked or served by this site (external datasheets are fine)
      if (/\.pdf(\?|#|$)/i.test(raw) && (!/^https?:/i.test(raw) || raw.startsWith(BASE))) problems.push(`${p}: links a local PDF (${raw})`);
      if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/_next/")) continue;
      const t = raw.split("#")[0];
      if (!t) continue;
      if (!targets.has(t)) targets.set(t, new Set());
      targets.get(t)!.add(p);
    }
  });

  const list = [...targets.keys()];
  await pool(list, 8, async (t) => {
    const res = await fetch(BASE + t, { redirect: "follow" });
    if (res.status !== 200) problems.push(`${t}: ${res.status} (linked from ${[...targets.get(t)!].slice(0, 3).join(", ")})`);
    else await res.arrayBuffer();
  });

  console.log(`check-links: ${pages.length} pages crawled, ${list.length} internal targets checked`);
  if (problems.length) {
    console.error(problems.sort().join("\n"));
    console.error(`${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log("check-links: OK");
}

main();
