import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? { ...pageMeta(lang, "/offline", t(lang, "offline.title")), robots: { index: false } } : {};
}

export default async function OfflinePage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return (
    <>
      <PageTitle title={t(lang, "offline.title")} intro={t(lang, "offline.text")} />
      <p className="flex flex-wrap gap-2">
        <Link className="btn btn-primary" href={`/${lang}/modules`}>
          {t(lang, "nav.modules")}
        </Link>
        <Link className="btn" href={`/${lang}/planner`}>
          {t(lang, "nav.planner")}
        </Link>
      </p>
    </>
  );
}
