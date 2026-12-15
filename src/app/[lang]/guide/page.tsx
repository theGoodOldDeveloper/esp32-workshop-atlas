import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { guide } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";
import { PdfButton } from "@/components/Header";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/guide", t(lang, "guide.title"), t(lang, "guide.intro")) : {};
}

export default async function GuidePage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  // group consecutive pages of the same chapter ("Title / 2")
  const chapters: { title: string; pages: number[] }[] = [];
  for (const p of guide.pages[lang]) {
    const base = p.title.split(/\s+\/\s+\d+$/)[0].trim();
    const last = chapters.at(-1);
    if (last && last.title === base) last.pages.push(p.page);
    else chapters.push({ title: base, pages: [p.page] });
  }
  return (
    <>
      <PageTitle title={t(lang, "guide.title")} intro={t(lang, "guide.intro")} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <PdfButton lang={lang} />
        <span className="text-sm text-slate-600">{t(lang, "pdf.short")}</span>
      </div>
      <h2 className="mb-2 text-xl font-semibold text-navy-900">{t(lang, "guide.contents")}</h2>
      <ol className="card divide-y divide-slate-100">
        {chapters.map((c) => (
          <li key={c.pages[0]} className="flex items-baseline justify-between gap-3 px-4 py-2">
            <Link href={`/${lang}/guide/${c.pages[0]}`}>{c.title}</Link>
            <span className="shrink-0 text-sm text-slate-500 tabular-nums">
              {c.pages.length > 1 ? `${c.pages[0]}–${c.pages.at(-1)}` : c.pages[0]}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
