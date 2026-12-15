import { Suspense } from "react";
import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";
import { ModuleExplorer } from "@/components/client/ModuleExplorer";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/modules", t(lang, "nav.modules")) : {};
}

export default async function ModulesPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return (
    <>
      <PageTitle title={t(lang, "nav.modules")} intro={t(lang, "home.stats", { m: catalog.meta.counts.modules, b: catalog.meta.counts.boards, p: catalog.meta.counts.projects, e: catalog.meta.counts.examples })} />
      <Suspense
        fallback={
          /* static, crawlable list shown until the client catalog loads */
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.modules.map((m) => (
              <li key={m.id}>
                <Link href={`/${lang}/modules/${m.id}`}>
                  <span className="font-mono text-xs">{m.id}</span> {m.names[lang]}
                </Link>
              </li>
            ))}
          </ul>
        }
      >
        <ModuleExplorer lang={lang} />
      </Suspense>
    </>
  );
}
