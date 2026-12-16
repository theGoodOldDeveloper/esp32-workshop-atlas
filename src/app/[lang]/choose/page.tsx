import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle, Section } from "@/components/ui";
import { AnswerCard } from "@/components/AnswerCard";
import { ChooseBox } from "@/components/client/ChooseBox";
import { answerNames } from "@/lib/answers";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/choose", t(lang, "choose.title"), t(lang, "choose.intro")) : {};
}

export default async function ChoosePage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const names = answerNames(catalog, lang);
  return (
    <>
      <PageTitle title={t(lang, "choose.title")} intro={t(lang, "choose.intro")} />
      <Suspense fallback={<p aria-busy="true">{t(lang, "search.loading")}</p>}>
        <ChooseBox lang={lang} />
      </Suspense>
      <Section id="all" title={lang === "hu" ? "Kidolgozott válaszok" : "Worked answers"}>
        <div className="space-y-4">
          {catalog.answers.map((a) => (
            <AnswerCard key={a.id} lang={lang} a={a} names={names} open={false} />
          ))}
        </div>
      </Section>
    </>
  );
}
