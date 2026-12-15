import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";
import { Compare } from "@/components/client/Compare";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/compare", t(lang, "compare.title"), t(lang, "compare.intro")) : {};
}

export default async function ComparePage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return (
    <>
      <PageTitle title={t(lang, "compare.title")} intro={t(lang, "compare.intro")} />
      <Suspense fallback={<p>{t(lang, "search.loading")}</p>}>
        <Compare lang={lang} />
      </Suspense>
    </>
  );
}
