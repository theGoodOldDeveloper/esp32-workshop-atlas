import Link from "next/link";
import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t, l } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { SearchBox } from "@/components/client/SearchBox";
import { PdfButton, MAIN_NAV } from "@/components/Header";
import { Callout } from "@/components/ui";

const EXAMPLES: Record<Lang, string[]> = {
  en: ["humidity I2C", "true CO2", "reed switch", "0x77", "static presence at the desk", "soil moisture", "5V logic"],
  hu: ["páratartalom I2C", "valódi CO2", "reed kontaktus", "0x77", "jelenlét az íróasztalnál", "talajnedvesség", "3,3 V logika"],
};
const ICONS: Record<string, string> = {
  tasks: "🎯",
  boards: "🧩",
  modules: "🌡️",
  planner: "🔌",
  esphome: "📄",
  troubleshooting: "🩺",
};

export default async function Home({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const c = catalog.meta.counts;
  return (
    <>
      <section className="-mx-3 -mt-5 bg-gradient-to-b from-navy-900 to-navy-800 px-4 pt-8 pb-10 text-white sm:-mx-4 sm:-mt-8 sm:rounded-b-3xl sm:px-8">
        <p className="text-xs font-semibold tracking-widest text-gold-400 uppercase">{t(lang, "site.short")}</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{t(lang, "site.name")}</h1>
        <p className="mt-2 max-w-2xl text-teal-100">{t(lang, "site.tagline")}</p>
        <div className="mt-6 max-w-3xl">
          <h2 className="mb-2 text-lg font-semibold">{t(lang, "home.searchTitle")}</h2>
          <Suspense>
            <SearchBox lang={lang} big placeholder={t(lang, "search.placeholder")} label={t(lang, "search.label")} button={t(lang, "search.button")} />
          </Suspense>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-200">
            <span>{t(lang, "search.examples")}:</span>
            {EXAMPLES[lang].map((q) => (
              <Link key={q} href={`/${lang}/modules?q=${encodeURIComponent(q)}`} className="rounded-full bg-white/10 px-2.5 py-1 text-white no-underline hover:bg-white/20">
                {q}
              </Link>
            ))}
          </p>
        </div>
        <p className="mt-6 text-sm text-slate-300">{t(lang, "home.stats", { m: c.modules, b: c.boards, p: c.projects, e: c.examples })}</p>
      </section>

      <nav className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label={t(lang, "home.browse")}>
        {MAIN_NAV.map(([href, key]) => (
          <Link key={href} href={`/${lang}/${href}`} className="card flex min-w-0 items-center gap-2 p-3 text-navy-900 no-underline hover:border-teal-500 hover:no-underline sm:gap-3 sm:p-4">
            <span aria-hidden className="text-2xl">
              {ICONS[href]}
            </span>
            <span className="min-w-0 font-semibold break-words hyphens-auto">{t(lang, key)}</span>
          </Link>
        ))}
      </nav>

      <section className="mt-10">
        <h2 className="mb-3 text-xl font-semibold text-navy-900">{t(lang, "home.tasksTitle")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.tasks.map((task) => (
            <li key={task.id}>
              <Link href={`/${lang}/tasks/${task.id}`} className="card block h-full p-4 no-underline hover:border-teal-500 hover:no-underline">
                <span className="font-semibold text-navy-900">{l(lang, task.title)}</span>
                <span className="mt-1 line-clamp-2 block text-sm text-slate-600">{l(lang, task.why)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-lg font-semibold text-navy-900">{t(lang, "home.newTitle")}</h2>
          <p className="mt-2 text-slate-700">{t(lang, "home.newText", { r: c.researchModules, nb: c.researchBoards })}</p>
          <p className="mt-3 flex flex-wrap gap-2">
            <Link className="btn" href={`/${lang}/modules?origin=research`}>
              🔬 {t(lang, "origin.research")}
            </Link>
            <Link className="btn" href={`/${lang}/planner`}>
              🔌 {t(lang, "nav.planner")}
            </Link>
          </p>
        </div>
        <div className="card border-gold-500/50 bg-gold-100/40 p-5">
          <h2 className="text-lg font-semibold text-navy-900">{t(lang, "home.pdfTitle")}</h2>
          <p className="mt-2 text-slate-700">{t(lang, "home.pdfText")}</p>
          <div className="mt-3">
            <PdfButton lang={lang} />
          </div>
          <p className="mt-2 text-sm text-slate-600">{t(lang, "pdf.note")}</p>
        </div>
      </section>
      <Callout kind="warn">{t(lang, "home.safety")}</Callout>
    </>
  );
}
