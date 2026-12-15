import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { pageMeta, type LangParams } from "@/lib/meta";
import { Callout, PageTitle } from "@/components/ui";
import { Planner } from "@/components/client/Planner";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/planner", t(lang, "planner.title"), t(lang, "planner.intro")) : {};
}

export default async function PlannerPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return (
    <>
      <PageTitle title={t(lang, "planner.title")} intro={t(lang, "planner.intro")} />
      <Callout kind="warn">{t(lang, "home.safety")}</Callout>
      <Suspense fallback={<p>{t(lang, "search.loading")}</p>}>
        <Planner lang={lang} />
      </Suspense>
    </>
  );
}
