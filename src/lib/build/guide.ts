/** Publication pages, figures and the full-text document index (chapters, figures, tables, examples, troubleshooting). */
import type { Block, Catalog, L10n, Page } from "../types";

export interface FigureMeta {
  img: number;
  page: number;
  file: string;
  w: { en: number; hu: number };
  h: { en: number; hu: number };
  caption: L10n;
  alt: L10n;
  module: string | null;
}

export interface Guide {
  pages: { en: Page[]; hu: Page[] };
  figures: FigureMeta[];
  index: { en: { term: string; page: number }[]; hu: { term: string; page: number }[] };
}

export interface SearchDoc {
  id: string;
  kind: "chapter" | "table" | "figure" | "example" | "troubleshooting" | "project" | "board" | "task";
  page: number | null;
  href: string; // path without the language prefix
  title: L10n;
  text: L10n;
}

const MODULE_HEADING = /^(M\d{3}) · (.+)$/;
const isModulePage = (p: Page) => p.sections.some((s) => MODULE_HEADING.test(s.heading ?? ""));

export function buildGuide(
  chapters: { en: Page[]; hu: Page[] },
  figures: { img: number; page: number; file: string; w: number; h: number; en_w: number; en_h: number }[],
  index: { en: { term: string; page: number }[]; hu: { term: string; page: number }[] },
  catalog: Catalog,
): Guide {
  const byPage = (lang: "en" | "hu", n: number) => chapters[lang].find((p) => p.page === n);
  const metas: FigureMeta[] = figures
    .slice()
    .sort((a, b) => a.img - b.img)
    .map((f) => {
      const pe = byPage("en", f.page)!;
      const ph = byPage("hu", f.page)!;
      const secIdx = pe.sections.findIndex((s) => s.blocks.some((b) => b.type === "figure" && b.img === f.img));
      const heading = pe.sections[secIdx]?.heading ?? "";
      const mm = heading.match(MODULE_HEADING);
      let caption: L10n;
      let alt: L10n;
      let modId: string | null = null;
      if (mm) {
        modId = mm[1];
        const mod = catalog.modules.find((m) => m.id === modId)!;
        caption = { en: `${mod.names.en} – wiring sketch`, hu: `${mod.names.hu} – bekötési vázlat` };
        alt = {
          en: `Functional sketch: ${mod.names.en} connected to the ESP32-DevKitC V4 (WROOM-32E); the pin labels on the wires match the wiring table.`,
          hu: `Funkcióvázlat: ${mod.names.hu} bekötve az ESP32-DevKitC V4 (WROOM-32E) panelhez; a vezetékek feliratai megegyeznek a bekötési táblázattal.`,
        };
      } else if (f.page === 1) {
        caption = { en: "Cover of the ESP32 • Home Assistant Workshop Atlas", hu: "Az ESP32 • Home Assistant műhelyatlasz borítója" };
        alt = { en: "Cover illustration with ESP32 boards and sensor modules.", hu: "Borítóillusztráció ESP32-panelekkel és szenzormodulokkal." };
      } else if (f.page >= 6 && f.page <= 9) {
        caption = { en: `${pe.title} – header layout`, hu: `${ph.title} – tüskesor-kiosztás` };
        alt = {
          en: `Header layout of the ${pe.title}; the same pins are listed in the interactive pin table.`,
          hu: `A(z) ${ph.title} tüskesor-kiosztása; ugyanezek a lábak szerepelnek az interaktív lábtáblázatban.`,
        };
      } else {
        caption = { en: pe.title, hu: ph.title };
        alt = { en: `Reference image: ${pe.title}.`, hu: `Referenciakép: ${ph.title}.` };
      }
      return { img: f.img, page: f.page, file: f.file, w: { en: f.en_w, hu: f.w }, h: { en: f.en_h, hu: f.h }, caption, alt, module: modId };
    });
  return { pages: chapters, figures: metas, index };
}

function blocksText(blocks: Page["sections"][number]["blocks"]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    if (b.type === "para") parts.push(String(b.text));
    else if (b.type === "label") parts.push(`${b.label}: ${b.text}`);
    else if (b.type === "table") {
      const t = b as unknown as { head: string[]; rows: string[][] };
      parts.push([t.head.join(" | "), ...t.rows.map((r) => r.join(" | "))].join("\n"));
    } else if (b.type === "code") parts.push(String(b.text));
    else if (b.type === "pinrow") parts.push(`${b.header}: ${(b.pins as string[]).join(" ")}`);
  }
  return parts.join("\n");
}

export function buildSearchDocs(guide: Guide, catalog: Catalog): SearchDoc[] {
  const docs: SearchDoc[] = [];
  for (const pe of guide.pages.en) {
    if (pe.sections.some((s) => s.blocks.some((b) => b.type === "index")) || isModulePage(pe)) continue; // index pages; module cards are indexed as modules
    const ph = guide.pages.hu.find((p) => p.page === pe.page)!;
    pe.sections.forEach((se, i) => {
      const sh = ph.sections[i];
      const textEn = blocksText(se.blocks);
      const textHu = sh ? blocksText(sh.blocks) : "";
      if (!textEn.trim() && !textHu.trim()) return;
      const hasTable = se.blocks.some((b) => b.type === "table");
      const kind: SearchDoc["kind"] = pe.page === 63 ? "troubleshooting" : pe.page >= 52 && pe.page <= 61 ? "example" : hasTable ? "table" : "chapter";
      docs.push({
        id: `g${pe.page}-${i}`,
        kind,
        page: pe.page,
        href: `/guide/${pe.page}#s${i}`,
        title: { en: se.heading ? `${pe.title} – ${se.heading}` : pe.title, hu: sh?.heading ? `${ph.title} – ${sh.heading}` : ph.title },
        text: { en: textEn, hu: textHu },
      });
    });
  }
  for (const f of guide.figures) {
    docs.push({ id: `f${f.img}`, kind: "figure", page: f.page, href: f.module ? `/modules/${f.module}` : `/guide/${f.page}`, title: f.caption, text: f.alt });
  }
  for (const m of catalog.modules) {
    m.troubleshooting.forEach((t, i) =>
      docs.push({ id: `t-${m.id}-${i}`, kind: "troubleshooting", page: m.page, href: `/modules/${m.id}#troubleshooting`, title: { en: `${m.names.en}: ${t.s.en}`, hu: `${m.names.hu}: ${t.s.hu}` }, text: t.f }),
    );
  }
  for (const p of catalog.projects) {
    docs.push({ id: `p-${p.id}`, kind: "project", page: null, href: `/projects/${p.id}`, title: p.title, text: { en: `${p.goal.en} ${p.placement.en}`, hu: `${p.goal.hu} ${p.placement.hu}` } });
    p.faults.forEach((t, i) => docs.push({ id: `p-${p.id}-t${i}`, kind: "troubleshooting", page: null, href: `/projects/${p.id}#faults`, title: { en: `${p.title.en}: ${t.s.en}`, hu: `${p.title.hu}: ${t.s.hu}` }, text: t.f }));
  }
  for (const b of catalog.boards) {
    docs.push({ id: `b-${b.id}`, kind: "board", page: b.page ?? null, href: `/boards/${b.id}`, title: { en: b.name, hu: b.name }, text: { en: `${b.text.summary.en} ${b.text.limits.en}`, hu: `${b.text.summary.hu} ${b.text.limits.hu}` } });
  }
  for (const t of catalog.tasks) {
    docs.push({ id: `k-${t.id}`, kind: "task", page: null, href: `/tasks/${t.id}`, title: t.title, text: { en: t.why.en, hu: t.why.hu } });
  }
  return docs.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Second-edition pages (65–138) extracted from the PDF (scripts/extract_edition2.py). */
export interface Ed2Pages {
  first: number;
  pages: number;
  items: Record<string, { section: string; title: string; paras: string[]; ids: string[] }>;
}

/** Internal check markers of the hand-over ("C-P8-UART / board:…") are not publication text. */
const INTERNAL = /^C-[A-Z0-9-]+ \/ \S+$/;
const INDEX_LINE = /^(.+?)\s+(\d{1,3})$/;

/**
 * Edition 1 pages before `first` stay; from `first` on the second-edition pages replace them
 * (its own index starts at p. 130). Index pages become `index` blocks, the other pages paragraphs plus
 * a `refs` block with the atlas codes mentioned on the page.
 */
export function mergeEd2Pages(chapters: { en: Page[]; hu: Page[] }, ed2: { en: Ed2Pages; hu: Ed2Pages } | null): { en: Page[]; hu: Page[] } {
  if (!ed2) return chapters;
  const out = { en: [] as Page[], hu: [] as Page[] };
  for (const lang of ["en", "hu"] as const) {
    const src = ed2[lang];
    out[lang] = chapters[lang].filter((p) => p.page < src.first);
    for (let n = src.first; n <= src.pages; n++) {
      const it = src.items[String(n)];
      if (!it) continue;
      const title = it.title.replace(/\s+\/\s+/g, " / ");
      const paras = it.paras.filter((p) => !INTERNAL.test(p.trim()));
      const isIndex = /mutató|index/i.test(it.title) && paras.filter((p) => INDEX_LINE.test(p)).length > paras.length * 0.8;
      const blocks: Block[] = isIndex
        ? paras.flatMap((p) => {
            const m = p.match(INDEX_LINE);
            return m ? [{ type: "index", term: m[1], page: Number(m[2]) }] : [];
          })
        : paras.map((p) => ({ type: "para", text: p }));
      if (!isIndex && it.ids.length) blocks.push({ type: "refs", ids: it.ids });
      out[lang].push({ page: n, title, sections: [{ heading: it.section && !isIndex ? it.section : null, blocks }] });
    }
  }
  return out;
}
