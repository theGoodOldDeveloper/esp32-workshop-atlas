import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, pageOf } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";
import { PageBlocks } from "@/components/Blocks";
import { TroubleList, type TroubleItem } from "@/components/client/TroubleList";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/troubleshooting", t(lang, "troubleshooting.title"), t(lang, "troubleshooting.intro")) : {};
}

export default async function TroubleshootingPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const bench = pageOf(lang, 63);
  const items: TroubleItem[] = [
    ...catalog.modules.flatMap((m) =>
      m.troubleshooting.map((x, i) => ({ key: `${m.id}-${i}`, group: "modules" as const, title: `${m.id} · ${m.names[lang]}`, href: `/${lang}/modules/${m.id}#troubleshooting`, s: l(lang, x.s), f: l(lang, x.f) })),
    ),
    ...catalog.projects.flatMap((p) => p.faults.map((x, i) => ({ key: `${p.id}-${i}`, group: "projects" as const, title: `${p.id} · ${l(lang, p.title)}`, href: `/${lang}/projects/${p.id}#faults`, s: l(lang, x.s), f: l(lang, x.f) }))),
  ];
  return (
    <>
      <PageTitle title={t(lang, "troubleshooting.title")} intro={t(lang, "troubleshooting.intro")} />
      {bench && (
        <details className="card mb-6 p-4" open>
          <summary className="cursor-pointer text-lg font-semibold text-navy-900">📘 {t(lang, "troubleshooting.bench")}</summary>
          <PageBlocks page={bench} lang={lang} />
        </details>
      )}
      <TroubleList
        items={items}
        placeholder={t(lang, "troubleshooting.filter")}
        labels={{ modules: t(lang, "troubleshooting.modules"), projects: t(lang, "troubleshooting.projects"), symptom: t(lang, "troubleshooting.symptom"), fix: t(lang, "troubleshooting.fix") }}
      />
    </>
  );
}
