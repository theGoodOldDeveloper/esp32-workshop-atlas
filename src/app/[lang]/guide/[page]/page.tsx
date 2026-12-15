import Link from "next/link";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { guide, pageOf, LOCAL_PDF } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { PageBlocks } from "@/components/Blocks";

export const dynamicParams = false;
export const generateStaticParams = () => guide.pages.en.map((p) => ({ page: String(p.page) }));
type P = { params: Promise<{ lang: string; page: string }> };

export async function generateMetadata({ params }: P) {
  const { lang, page } = await params;
  if (!isLang(lang)) return {};
  const p = pageOf(lang, Number(page));
  return p ? pageMeta(lang, `/guide/${page}`, `${p.title} – ${t(lang, "guide.page", { p: p.page })}`) : {};
}

export default async function GuidePageView({ params }: P) {
  const { lang: lg, page } = await params;
  if (!isLang(lg)) notFound();
  const lang: Lang = lg;
  const n = Number(page);
  const p = pageOf(lang, n);
  if (!p) notFound();
  const max = guide.pages[lang].length;
  const nav = (
    <nav className="my-4 flex items-center justify-between gap-2 text-sm" aria-label={t(lang, "guide.contents")}>
      {n > 1 ? (
        <Link className="btn" href={`/${lang}/guide/${n - 1}`} rel="prev">
          ← {t(lang, "guide.prev")}
        </Link>
      ) : (
        <span />
      )}
      <Link href={`/${lang}/guide`}>{t(lang, "guide.contents")}</Link>
      {n < max ? (
        <Link className="btn" href={`/${lang}/guide/${n + 1}`} rel="next">
          {t(lang, "guide.next")} →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
  return (
    <article>
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge badge-info">📘 {t(lang, "guide.publicationContent")}</span>
        <span className="badge badge-muted" data-testid="guide-page">
          {t(lang, "guide.page", { p: n })}
        </span>
        {LOCAL_PDF && (
          <a href={`/local-pdf/${lang}#page=${n}`} target="_blank" rel="noopener" className="text-sm">
            PDF #page={n}
          </a>
        )}
      </div>
      <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">{p.title}</h1>
      {nav}
      <PageBlocks page={p} lang={lang} />
      {nav}
    </article>
  );
}
