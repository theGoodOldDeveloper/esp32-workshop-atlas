/**
 * Bilingual PDF export of the atlas database (src/generated/catalog.json + guide.json).
 *
 *   npm run pdf              → out/pdf/esp32-atlas-db-en.pdf and -hu.pdf
 *   npm run pdf -- --lang hu
 *
 * Contents: cover, clickable table of contents with page numbers, worked answers (with the validated
 * ESPHome YAML), boards, displays, modules (wiring tables, wiring sketches and drawings), alphabetical
 * index with page numbers. Rendered by Playwright's Chromium in two passes: the first PDF tells (from
 * its named destinations, read with pdf-lib) on which page every anchor landed; the second pass writes
 * those page numbers into the contents and the index. The output is gitignored and never served.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRef, PDFString, PDFHexString } from "pdf-lib";
import type { Answer, Board, Catalog, Display, Lang, Module } from "../../src/lib/types";
import type { Guide } from "../../src/lib/build/guide";
import { hwValue } from "../../src/lib/hw-labels";

const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.join(ROOT, "out", "pdf");
const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/catalog.json"), "utf8")) as Catalog;
const guide = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/guide.json"), "utf8")) as Guide;

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const anchor = (s: string) => "a-" + s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const asset = (p: string) => pathToFileURL(path.join(ROOT, "public", p.replace(/^\//, ""))).href;
const exists = (p: string) => fs.existsSync(path.join(ROOT, "public", p.replace(/^\//, "")));

interface TocEntry { id: string; title: string; level: 1 | 2 }
interface IndexEntry { term: string; id: string }

const T = {
  en: {
    title: "ESP32 • Home Assistant Atlas", sub: "Database export: boards, displays, modules and worked answers", contents: "Contents",
    answers: "Worked answers", boards: "Development boards", displays: "Displays and touch panels", modules: "Sensors and modules", index: "Alphabetical index",
    why: "Why", picks: "Compatible devices", acc: "Accessories", wiring: "Wiring", limits: "Limits", check: "Check",
    family: "Chip family", vendor: "Vendor", flash: "Flash", psram: "PSRAM", radios: "Radios", usb: "USB", esphome: "ESPHome board", pins: "Key pins",
    size: "Size", res: "Resolution", iface: "Interface", touch: "Touch", profile: "Display profile", host: "Host required", body: "Outline (mm)",
    chip: "Chip", bus: "Bus", addr: "Address", supply: "Supply", board: "Board", module: "Module", platforms: "ESPHome platforms",
    unknown: "unknown", none: "no", yes: "yes", page: "p.", validated: "validated with esphome config",
    note: "Generated from the atlas database. Values marked as typical or unverified must be checked against the datasheet. ESPHome configurations were schema-checked with esphome config; not compiled and not tested on hardware.",
    notIdentified: "not identified", wiringSketch: "Wiring sketch", drawing: "Drawing", other: "other",
  },
  hu: {
    title: "ESP32 • Home Assistant atlasz", sub: "Adatbázis-kivonat: panelek, kijelzők, modulok és kidolgozott válaszok", contents: "Tartalom",
    answers: "Kidolgozott válaszok", boards: "Fejlesztőpanelek", displays: "Kijelzők és érintőpanelek", modules: "Érzékelők és modulok", index: "Betűrendes mutató",
    why: "Miért", picks: "Kompatibilis eszközök", acc: "Kiegészítők", wiring: "Bekötés", limits: "Korlátok", check: "Ellenőrzés",
    family: "Lapkacsalád", vendor: "Gyártó", flash: "Flash", psram: "PSRAM", radios: "Rádiók", usb: "USB", esphome: "ESPHome-panel", pins: "Fontos lábak",
    size: "Méret", res: "Felbontás", iface: "Interfész", touch: "Érintés", profile: "Kijelzőprofil", host: "Gazdapanel kell", body: "Külméret (mm)",
    chip: "Lapka", bus: "Busz", addr: "Cím", supply: "Táp", board: "Panel", module: "Modul", platforms: "ESPHome-platformok",
    unknown: "ismeretlen", none: "nem", yes: "igen", page: "o.", validated: "esphome config ellenőrzéssel validálva",
    note: "Az atlasz adatbázisából generálva. A tipikusnak vagy ellenőrizetlennek jelölt értékeket az adatlappal vesd össze. Az ESPHome-konfigurációkat esphome config sémaellenőrzéssel validáltuk; nincsenek lefordítva és hardveren tesztelve.",
    notIdentified: "nincs azonosítva", wiringSketch: "Bekötési vázlat", drawing: "Rajz", other: "egyéb",
  },
} as const;

function build(lang: Lang, pages: Map<string, number> | null): string {
  const t = T[lang];
  const toc: TocEntry[] = [];
  const index: IndexEntry[] = [];
  const pg = (id: string) => (pages ? String(pages.get(id) ?? "?") : "000");
  const val = (v: unknown) => (v === null || v === undefined || v === "" ? `<span class="muted">${t.unknown}</span>` : esc(v));
  const row = (k: string, v: unknown) => `<tr><th>${esc(k)}</th><td>${typeof v === "string" && v.startsWith("<") ? v : val(v)}</td></tr>`;
  const famName = (id: string | null) => cat.families.find((f) => f.id === id)?.name ?? id ?? t.other;
  const nameOf = (type: string, id: string) =>
    type === "board" ? cat.boards.find((b) => b.id === id)?.name : type === "display" ? cat.displays.find((d) => d.id === id)?.name : type === "module" ? cat.modules.find((m) => m.id === id)?.names[lang] : cat.projects.find((p) => p.id === id)?.title[lang];
  const refId = (type: string, id: string) => (type === "project" ? null : anchor(`${type}-${id}`));
  const link = (type: string, id: string, label: string) => {
    const r = refId(type, id);
    return r ? `<a href="#${r}">${esc(label)}</a> <span class="pg">(${t.page} ${pg(r)})</span>` : esc(label);
  };

  // ---- answers
  const ans = cat.answers.map((a: Answer) => {
    const id = anchor(`answer-${a.id}`);
    toc.push({ id, title: `${a.id} · ${a.q[lang]}`, level: 2 });
    return `<section class="item" id="${id}">
      <h3><span class="code">${a.id}</span>${esc(a.q[lang])}</h3>
      <p>${esc(a.why[lang])}</p>
      <h4>${t.picks}</h4><ul>${a.picks.map((p) => `<li>${link(p.type, p.id, nameOf(p.type, p.id) ?? p.id)} – ${esc(p.role[lang])}</li>`).join("")}</ul>
      <div class="cols"><div><h4>${t.acc}</h4><ul>${a.accessories[lang].map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div><h4>${t.wiring}</h4><ul>${a.wiring[lang].map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
      <p class="warn"><b>${t.limits}:</b> ${esc(a.limits[lang])}</p>
      <p><b>${t.check}:</b> ${esc(a.check[lang])}</p>
      <h4>ESPHome YAML ${a.validation?.ok ? `<span class="badge">✓ ${t.validated} ${esc(a.validation.esphome)}</span>` : ""}</h4>
      <pre>${esc(a.yamlText)}</pre>
    </section>`;
  });

  // ---- boards grouped by family
  const famOrder = [...new Set(cat.boards.map((b) => b.family ?? "zz"))].sort((a, b) => famName(a).localeCompare(famName(b)));
  const boardHtml = famOrder.map((fam) => {
    const list = cat.boards.filter((b) => (b.family ?? "zz") === fam).sort((a, b) => (a.code ?? "~").localeCompare(b.code ?? "~") || a.name.localeCompare(b.name));
    const gid = anchor(`fam-${fam}`);
    toc.push({ id: gid, title: `${famName(fam === "zz" ? null : fam)} (${list.length})`, level: 2 });
    return `<h2 class="group" id="${gid}">${esc(famName(fam === "zz" ? null : fam))}</h2>` + list.map((b: Board) => {
      const id = anchor(`board-${b.id}`);
      index.push({ term: b.name, id });
      if (b.code) index.push({ term: b.code, id });
      const ill = b.illustration && exists(b.illustration) ? `<img class="ill" src="${asset(b.illustration)}" alt="">` : "";
      return `<section class="item" id="${id}">
        <h3>${b.code ? `<span class="code">${esc(b.code)}</span>` : ""}${esc(b.name)}</h3>
        <p>${esc(b.text.summary[lang])}</p>
        <div class="cols"><table class="kv">${row(t.family, famName(b.family))}${row(t.vendor, b.vendor)}${row(t.flash, b.flash)}${row(t.psram, b.psram)}${row(t.radios, b.radios?.join(", "))}${row(t.usb, b.usb)}${row(t.esphome, b.esphome?.board)}</table>
        ${b.keyPins?.length ? `<table class="kv"><tr><th colspan="2">${t.pins}</th></tr>${b.keyPins.map(([k, v]) => row(String(k), `GPIO${v}`)).join("")}</table>` : ill}</div>
        ${b.keyPins?.length ? ill : ""}
        <p class="warn"><b>${t.limits}:</b> ${esc(b.text.limits[lang])}</p>
      </section>`;
    }).join("");
  });

  // ---- displays grouped by kind
  const kinds = [...new Set(cat.displays.map((d) => d.kind))].sort();
  const dispHtml = kinds.map((k) => {
    const list = cat.displays.filter((d) => d.kind === k).sort((a, b) => (a.inch ?? 0) - (b.inch ?? 0) || a.name.localeCompare(b.name));
    const gid = anchor(`kind-${k}`);
    const kl = hwValue(lang, "kind", k);
    toc.push({ id: gid, title: `${kl} (${list.length})`, level: 2 });
    return `<h2 class="group" id="${gid}">${esc(kl)}</h2>` + list.map((d: Display) => {
      const id = anchor(`display-${d.id}`);
      index.push({ term: d.name, id });
      if (d.code) index.push({ term: d.code, id });
      const ill = d.illustration && exists(d.illustration) ? `<img class="ill" src="${asset(d.illustration)}" alt="">` : "";
      return `<section class="item" id="${id}">
        <h3>${d.code ? `<span class="code">${esc(d.code)}</span>` : ""}${esc(d.name)}</h3>
        ${d.text?.summary ? `<p>${esc(d.text.summary[lang])}</p>` : ""}
        <div class="cols"><table class="kv">${row(t.size, d.inch ? `${d.inch}″` : null)}${row(t.res, d.px ? d.px.join(" × ") : null)}${row(t.iface, d.iface)}${row(t.touch, d.touch ? `${d.touch}${d.touchIc ? ` (${d.touchIc})` : ""}` : null)}${row(t.family, d.family ? famName(d.family) : null)}${row(t.profile, d.displayProfile ?? t.notIdentified)}${row(t.body, (d.mech?.bodyMm ?? d.outlineMm)?.map((v) => v ?? "?").join(" × "))}</table>${ill}</div>
        ${d.text?.limits ? `<p class="warn"><b>${t.limits}:</b> ${esc(d.text.limits[lang])}</p>` : ""}
      </section>`;
    }).join("");
  });

  // ---- modules grouped by category
  const cats = Object.keys(cat.taxonomy.categories).filter((c) => cat.modules.some((m) => m.category === c));
  const figOf = (id: string) => guide.figures.find((f) => f.module === id);
  const modHtml = cats.map((c) => {
    const rank = (id: string) => "MRXE".indexOf(id[0]);
    const list = cat.modules.filter((m) => m.category === c).sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));
    const gid = anchor(`cat-${c}`);
    const label = (cat.taxonomy.categories as Record<string, { en: string; hu: string }>)[c][lang];
    toc.push({ id: gid, title: `${label} (${list.length})`, level: 2 });
    return `<h2 class="group" id="${gid}">${esc(label)}</h2>` + list.map((m: Module) => {
      const id = anchor(`module-${m.id}`);
      index.push({ term: m.names[lang], id });
      index.push({ term: m.id, id });
      if (m.chip && m.chip !== m.names[lang]) index.push({ term: m.chip, id });
      const f = figOf(m.id);
      const img = f ? `<figure><img class="fig" src="${asset(`/figures/${lang}/${f.file}`)}" alt=""><figcaption>${t.wiringSketch}</figcaption></figure>` : m.drawing && exists(m.drawing) ? `<figure><img class="ill" src="${asset(m.drawing)}" alt=""><figcaption>${t.drawing}</figcaption></figure>` : "";
      const w = m.wiring?.pins?.length ? `<table class="kv"><tr><th>${t.board}</th><th>${t.module}</th></tr>${m.wiring.pins.map((p) => `<tr><td>${esc(p.board)}</td><td>${esc(p.module[lang])}</td></tr>`).join("")}</table>` : "";
      const tx = m.text as Record<string, { en: string; hu: string } | undefined>;
      return `<section class="item" id="${id}">
        <h3><span class="code">${m.id}</span>${esc(m.names[lang])}</h3>
        ${tx.description ? `<p>${esc(tx.description[lang])}</p>` : ""}
        <div class="cols"><table class="kv">${row(t.chip, m.chip)}${row(t.bus, m.bus?.join(", "))}${row(t.addr, m.addresses?.map((a) => a.v).join(", "))}${row(t.supply, m.supply ? `${m.supply.min ?? "?"}–${m.supply.max ?? "?"} V` : null)}${row(t.platforms, m.esphome?.platforms?.join(", "))}</table>${w ? `<div><h4>${t.wiring}</h4>${w}</div>` : ""}</div>
        ${img}
        ${tx.caution ? `<p class="warn"><b>${t.limits}:</b> ${esc(tx.caution[lang])}</p>` : ""}
      </section>`;
    }).join("");
  });

  // ---- index
  const coll = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
  const merged = new Map<string, Set<string>>();
  for (const e of index) {
    const k = e.term.trim();
    if (!k) continue;
    if (!merged.has(k)) merged.set(k, new Set());
    merged.get(k)!.add(e.id);
  }
  const terms = [...merged.entries()].sort((a, b) => coll.compare(a[0], b[0]));
  const indexHtml = terms
    .map(([term, ids]) => `<li>${esc(term)} <span class="dots"></span> ${[...ids].map((id) => `<a href="#${id}">${pg(id)}</a>`).join(", ")}</li>`)
    .join("");

  const chapters = [
    { id: "ch-answers", title: t.answers, body: ans.join("") },
    { id: "ch-boards", title: t.boards, body: boardHtml.join("") },
    { id: "ch-displays", title: t.displays, body: dispHtml.join("") },
    { id: "ch-modules", title: t.modules, body: modHtml.join("") },
  ];
  // the TOC lists chapters (level 1) and their groups (level 2) in document order
  const groupsOf = (i: number) => {
    const startIds = [ans, boardHtml, dispHtml, modHtml][i].length;
    return startIds;
  };
  let cursor = 0;
  const tocHtml = chapters
    .map((c, i) => {
      const n = groupsOf(i);
      const sub = toc.slice(cursor, cursor + n);
      cursor += n;
      return `<li class="l1"><a href="#${c.id}">${esc(c.title)}</a><span class="dots"></span><a href="#${c.id}">${pg(c.id)}</a></li>` +
        sub.map((s) => `<li class="l2"><a href="#${s.id}">${esc(s.title)}</a><span class="dots"></span><a href="#${s.id}">${pg(s.id)}</a></li>`).join("");
    })
    .join("") + `<li class="l1"><a href="#ch-index">${t.index}</a><span class="dots"></span><a href="#ch-index">${pg("ch-index")}</a></li>`;

  const c = cat.meta.counts;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(t.title)}</title><style>
  @page { size: A4; margin: 16mm 14mm 18mm 14mm; }
  * { box-sizing: border-box; }
  body { font: 9.5pt/1.4 "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #10233a; margin: 0; }
  h1 { font-size: 26pt; margin: 0 0 6mm; color: #0b3b66; }
  h1.ch { font-size: 20pt; break-before: page; border-bottom: 2px solid #0f766e; padding-bottom: 2mm; }
  h2.group { font-size: 13pt; color: #0f766e; margin: 6mm 0 2mm; break-after: avoid; }
  h3 { font-size: 11pt; margin: 0 0 1.5mm; color: #0b3b66; }
  h4 { font-size: 9.5pt; margin: 2mm 0 1mm; }
  .code { font: 600 8.5pt ui-monospace, Consolas, monospace; background: #e6f2f1; color: #0f766e; border-radius: 3px; padding: 0 4px; margin-right: 6px; }
  .item { break-inside: avoid; border: 1px solid #d5dee8; border-radius: 6px; padding: 3mm 4mm; margin: 0 0 3mm; }
  .cols { display: flex; gap: 4mm; align-items: flex-start; } .cols > * { flex: 1 1 0; min-width: 0; }
  table.kv { border-collapse: collapse; width: 100%; font-size: 8.5pt; } table.kv th, table.kv td { border-bottom: 1px solid #e5ebf1; padding: 0.6mm 1.5mm; text-align: left; vertical-align: top; } table.kv th { width: 38%; font-weight: 600; color: #3b4f66; }
  .warn { background: #fff7e6; border-left: 3px solid #d97706; padding: 1.5mm 2.5mm; margin: 2mm 0 0; }
  .muted { color: #7a8aa0; font-style: italic; }
  .badge { font-size: 7.5pt; font-weight: 600; color: #166534; background: #dcfce7; border-radius: 3px; padding: 0 4px; }
  pre { font: 7.6pt/1.3 ui-monospace, Consolas, monospace; background: #f3f6f9; border: 1px solid #d5dee8; padding: 2mm; white-space: pre-wrap; break-inside: auto; }
  section.item:has(pre) { break-inside: auto; }
  img.ill { max-width: 70mm; max-height: 55mm; object-fit: contain; } img.fig { max-width: 120mm; max-height: 75mm; object-fit: contain; }
  figure { margin: 2mm 0 0; } figcaption { font-size: 7.5pt; color: #5b6b80; }
  a { color: #0b5cad; text-decoration: none; } .pg { color: #5b6b80; font-size: 8pt; }
  ul { margin: 0; padding-left: 5mm; }
  .cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; }
  .cover p { font-size: 12pt; max-width: 150mm; } .cover .meta { font-size: 9pt; color: #5b6b80; }
  ol.toc, ol.idx { list-style: none; padding: 0; margin: 0; }
  ol.toc li { display: flex; align-items: baseline; gap: 2mm; padding: 0.7mm 0; } ol.toc li.l1 { font-weight: 700; margin-top: 2.5mm; font-size: 10.5pt; } ol.toc li.l2 { padding-left: 6mm; }
  .dots { flex: 1; border-bottom: 1px dotted #9aa8b8; transform: translateY(-1mm); }
  ol.idx { columns: 2; column-gap: 8mm; font-size: 8.5pt; } ol.idx li { display: flex; gap: 1.5mm; break-inside: avoid; }
  </style></head><body>
  <div class="cover"><h1>${esc(t.title)}</h1><p>${esc(t.sub)}</p>
    <p class="meta">${esc(cat.meta.dataVersion)} · ${esc(cat.meta.generated)} · ESPHome ${esc(cat.meta.esphomePinned)}<br>
    ${c.boards} ${esc(t.boards.toLowerCase())} · ${c.displays} ${esc(t.displays.toLowerCase())} · ${c.modules} ${esc(t.modules.toLowerCase())} · ${cat.answers.length} ${esc(t.answers.toLowerCase())}</p>
    <p class="meta">${esc(t.note)}</p></div>
  <h1 class="ch" id="ch-toc">${t.contents}</h1><ol class="toc">${tocHtml}</ol>
  ${chapters.map((ch) => `<h1 class="ch" id="${ch.id}">${esc(ch.title)}</h1>${ch.body}`).join("")}
  <h1 class="ch" id="ch-index">${t.index}</h1><ol class="idx">${indexHtml}</ol>
  </body></html>`;
}

/** Named destination → 1-based page number, from the Dests name tree Chromium writes for link targets. */
async function destPages(pdf: Buffer): Promise<Map<string, number>> {
  const doc = await PDFDocument.load(pdf);
  const pageIndex = new Map<string, number>();
  doc.getPages().forEach((p, i) => pageIndex.set(p.ref.toString(), i + 1));
  const out = new Map<string, number>();
  const ctx = doc.context;
  const str = (o: unknown) => (o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : String(o));
  const visit = (node: PDFDict) => {
    const names = node.lookupMaybe(PDFName.of("Names"), PDFArray);
    if (names) {
      for (let i = 0; i < names.size(); i += 2) {
        const key = str(names.get(i));
        let dest = ctx.lookup(names.get(i + 1));
        if (dest instanceof PDFDict) dest = dest.lookup(PDFName.of("D"));
        if (dest instanceof PDFArray) {
          const ref = dest.get(0);
          if (ref instanceof PDFRef && pageIndex.has(ref.toString())) out.set(key, pageIndex.get(ref.toString())!);
        }
      }
    }
    const kids = node.lookupMaybe(PDFName.of("Kids"), PDFArray);
    if (kids) for (let i = 0; i < kids.size(); i++) visit(kids.lookup(i, PDFDict));
  };
  const namesDict = doc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  const dests = namesDict?.lookupMaybe(PDFName.of("Dests"), PDFDict);
  if (dests) visit(dests);
  const old = doc.catalog.lookupMaybe(PDFName.of("Dests"), PDFDict);
  if (old) for (const [k, v] of old.entries()) {
    const d = ctx.lookup(v);
    const arr = d instanceof PDFDict ? d.lookup(PDFName.of("D")) : d;
    if (arr instanceof PDFArray) {
      const ref = arr.get(0);
      if (ref instanceof PDFRef && pageIndex.has(ref.toString())) out.set(k.decodeText(), pageIndex.get(ref.toString())!);
    }
  }
  return out;
}

async function main() {
  const only = process.argv.includes("--lang") ? [process.argv[process.argv.indexOf("--lang") + 1] as Lang] : (["hu", "en"] as Lang[]);
  fs.mkdirSync(OUT, { recursive: true });
  const channel = process.env.PW_CHANNEL ?? "chrome";
  const browser = await chromium.launch(channel ? { channel } : {});
  try {
    for (const lang of only) {
      const t = T[lang];
      const htmlFile = path.join(OUT, `print-${lang}.html`);
      const pdfFile = path.join(OUT, `esp32-atlas-db-${lang}.pdf`);
      const page = await browser.newPage();
      const render = async (map: Map<string, number> | null) => {
        fs.writeFileSync(htmlFile, build(lang, map));
        await page.goto(pathToFileURL(htmlFile).href, { waitUntil: "load" });
        return page.pdf({
          format: "A4",
          printBackground: true,
          outline: true,
          tagged: true,
          displayHeaderFooter: true,
          headerTemplate: `<div style="font-size:7pt;color:#7a8aa0;width:100%;padding:0 14mm;">${esc(t.title)} · ${esc(cat.meta.dataVersion)}</div>`,
          footerTemplate: `<div style="font-size:8pt;color:#5b6b80;width:100%;text-align:center;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
          margin: { top: "16mm", bottom: "18mm", left: "14mm", right: "14mm" },
        });
      };
      let map = await destPages(await render(null));
      let pdf: Buffer = Buffer.alloc(0);
      for (let pass = 0; pass < 3; pass++) {
        pdf = await render(map);
        const next = await destPages(pdf);
        const stable = [...next].every(([k, v]) => map.get(k) === v);
        map = next;
        if (stable) break;
      }
      fs.writeFileSync(pdfFile, pdf);
      const total = (await PDFDocument.load(pdf)).getPageCount();
      const missing = ["ch-answers", "ch-boards", "ch-displays", "ch-modules", "ch-index"].filter((id) => !map.has(id));
      console.log(`${lang}: ${path.relative(ROOT, pdfFile)} · ${total} pages · ${map.size} link targets${missing.length ? ` · MISSING ${missing.join(",")}` : ""}`);
      if (missing.length) process.exitCode = 1;
      await page.close();
      fs.rmSync(htmlFile);
    }
  } finally {
    await browser.close();
  }
}

main();
