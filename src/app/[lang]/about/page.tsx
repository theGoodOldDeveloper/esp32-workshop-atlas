import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, moduleById, boardById } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle, Section } from "@/components/ui";
import { PdfButton } from "@/components/Header";

const COUNT_LABEL: Record<string, { en: string; hu: string }> = {
  modules: { en: "modules", hu: "modul" },
  publicationModules: { en: "publication modules", hu: "kiadványbeli modul" },
  researchModules: { en: "research modules", hu: "kutatási modul" },
  boards: { en: "boards", hu: "panel" },
  researchBoards: { en: "research boards", hu: "kutatási panel" },
  briefModules: { en: "brief sheets", hu: "rövid adatlap" },
  displays: { en: "displays", hu: "kijelző" },
  pinouts: { en: "pinouts", hu: "lábkiosztás" },
  families: { en: "chip families", hu: "lapkacsalád" },
  tasks: { en: "tasks", hu: "feladat" },
  projects: { en: "projects", hu: "projekt" },
  examples: { en: "ESPHome examples", hu: "ESPHome-példa" },
  corrections: { en: "corrections", hu: "javítás" },
  openQuestions: { en: "open questions", hu: "nyitott kérdés" },
  answers: { en: "worked answers", hu: "kidolgozott válasz" },
};

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/about", t(lang, "about.title")) : {};
}

function scopeLink(lang: Lang, scope: string) {
  if (/^[MR]\d{3}$/.test(scope) && moduleById(scope)) return <Link href={`/${lang}/modules/${scope}`}>{scope} {moduleById(scope)!.name}</Link>;
  if (scope.startsWith("page:")) return <Link href={`/${lang}/guide/${scope.slice(5)}`}>{t(lang, "guide.page", { p: scope.slice(5) })}</Link>;
  if (boardById(scope)) return <Link href={`/${lang}/boards/${scope}`}>{boardById(scope)!.name}</Link>;
  return <span>{scope}</span>;
}

export default async function AboutPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const c = catalog.meta.counts;
  const tally = <T,>(xs: T[], key: (x: T) => string | null | undefined, top = 10): [string, number][] => {
    const m = new Map<string, number>();
    for (const x of xs) {
      const k = key(x) ?? (lang === "hu" ? "ismeretlen" : "unknown");
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, top);
  };
  const famName = (id: string | null) => catalog.families.find((f) => f.id === id)?.name ?? id;
  const stats: { title: { en: string; hu: string }; rows: [string, number][] }[] = [
    { title: { en: "Boards by chip family", hu: "Panelek lapkacsalád szerint" }, rows: tally(catalog.boards, (b) => famName(b.family), 12) },
    { title: { en: "Boards by vendor (top 10)", hu: "Panelek gyártó szerint (top 10)" }, rows: tally(catalog.boards, (b) => b.vendor) },
    { title: { en: "Displays by type", hu: "Kijelzők típus szerint" }, rows: tally(catalog.displays, (d) => d.kind) },
  ];
  return (
    <>
      <PageTitle title={t(lang, "about.title")} />
      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <div className="text-sm text-slate-600">{t(lang, "about.version")}</div>
          <div className="font-mono font-semibold" data-testid="about-version">
            {catalog.meta.dataVersion}
          </div>
        </div>
        <div>
          <div className="text-sm text-slate-600">{t(lang, "about.generated")}</div>
          <div className="font-semibold">{catalog.meta.generated}</div>
        </div>
        <div>
          <div className="text-sm text-slate-600">ESPHome</div>
          <div className="font-semibold">{catalog.meta.esphomePinned}</div>
        </div>
      </div>
      <Section id="counts" title={t(lang, "about.counts")}>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(c).map(([k, v]) => (
            <li key={k} className="card p-3">
              <div className="text-2xl font-bold text-navy-900 tabular-nums">{v}</div>
              <div className="text-xs text-slate-600">{COUNT_LABEL[k]?.[lang] ?? k}</div>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="stats" title={lang === "hu" ? "Eszközstatisztika" : "Device statistics"}>
        <div className="grid gap-3 md:grid-cols-3">
          {stats.map((g) => (
            <div key={g.title.en} className="card p-3">
              <h3 className="font-semibold text-navy-900">{g.title[lang]}</h3>
              <table className="tbl mt-1 text-sm">
                <tbody>
                  {g.rows.map(([k, v]) => (
                    <tr key={k}>
                      <th scope="row" className="font-normal">{k}</th>
                      <td className="text-right tabular-nums">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {lang === "hu"
            ? "A második kiadás: 138 oldal, 101 modullap, 24 kijelző, 24 további panel, 8 projekt, betűrendes mutató a 130. oldaltól."
            : "Second edition: 138 pages, 101 module sheets, 24 displays, 24 additional boards, 8 projects, alphabetical index from p. 130."}
        </p>
      </Section>
      <Section id="method" title={t(lang, "about.method")}>
        <p className="max-w-3xl">{t(lang, "about.methodText")}</p>
        <p className="mt-2 max-w-3xl">{t(lang, "about.esphome", { v: catalog.meta.esphomePinned })}</p>
        <ul className="mt-3 space-y-1 text-sm">
          {Object.entries(catalog.params.statuses).map(([k, v]) => (
            <li key={k}>
              <span className="font-semibold">{t(lang, `status.${k}` as "status.ver")}</span>: {l(lang, v)}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="corrections" title={t(lang, "about.corrections")}>
        <ul className="space-y-2">
          {catalog.corrections.map((x) => (
            <li key={x.id} className="card p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-muted font-mono">{x.id}</span>
                {scopeLink(lang, x.scope)}
                <span className="text-slate-500">{x.field}</span>
              </div>
              <p className="mt-1 text-slate-500 line-through">{x.orig}</p>
              <p className="mt-1">{l(lang, x.now)}</p>
              <p className="mt-1 text-slate-600">{l(lang, x.why)}</p>
              {x.src && (
                <a href={x.src} target="_blank" rel="noopener noreferrer" className="text-xs">
                  {x.src}
                </a>
              )}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="open" title={t(lang, "about.openQuestions")}>
        <ul className="list-disc space-y-1 pl-5">
          {catalog.openQuestions.map((q, i) => (
            <li key={i}>
              {scopeLink(lang, q.scope)}: {l(lang, q.q)}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="offline" title={t(lang, "about.offline")}>
        <p>{t(lang, "about.offlineText")}</p>
      </Section>
      <Section id="pdf" title={t(lang, "home.pdfTitle")}>
        <p className="mb-2">{t(lang, "home.pdfText")}</p>
        <PdfButton lang={lang} />
        <p className="mt-2 text-sm text-slate-600">{t(lang, "pdf.note")}</p>
        <p className="mt-4 text-xs text-slate-500">{t(lang, "about.license")}</p>
      </Section>
    </>
  );
}
