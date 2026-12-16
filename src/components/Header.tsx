import Link from "next/link";
import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { MAILERLITE_FORM_URL } from "@/lib/config";
import { LangSwitch } from "./client/LangSwitch";
import { ThemeSwitch } from "./client/ThemeSwitch";
import { SearchBox } from "./client/SearchBox";

export const MAIN_NAV = [
  ["tasks", "nav.tasks"],
  ["choose", "nav.choose"],
  ["boards", "nav.boards"],
  ["displays", "nav.displays"],
  ["modules", "nav.modules"],
  ["planner", "nav.planner"],
  ["esphome", "nav.esphome"],
  ["troubleshooting", "nav.troubleshooting"],
] as const;
const MORE_NAV = [
  ["mounting", "nav.mounting"],
  ["guide", "nav.guide"],
  ["compare", "nav.compare"],
  ["favorites", "nav.favorites"],
  ["about", "nav.about"],
] as const;

export function PdfButton({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  return (
    <a
      href={MAILERLITE_FORM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`btn btn-gold ${compact ? "!min-h-9 !px-2.5" : ""}`}
      title={t(lang, "pdf.note")}
      data-testid="pdf-button"
    >
      <span aria-hidden>📩</span>
      <span>{t(lang, "pdf.button")}</span>
      <span className="sr-only"> – {t(lang, "pdf.note")}</span>
    </a>
  );
}

export function Header({ lang }: { lang: Lang }) {
  return (
    <header className="sticky top-0 z-30 bg-deep-900 text-white shadow">
      <a href="#main" className="skip-link">
        {t(lang, "nav.skip")}
      </a>
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3">
        <Link href={`/${lang}`} className="flex shrink-0 items-center gap-2 text-white no-underline hover:no-underline">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-md bg-brand-500 text-sm font-bold">
            32
          </span>
          <span className="hidden leading-tight font-semibold sm:block">
            ESP32 <span className="text-gold-400">•</span> HA
            <span className="block text-xs font-normal text-white/70">{t(lang, "site.short")}</span>
          </span>
        </Link>
        <div className="hidden min-w-0 flex-1 md:block">
          <Suspense>
            <SearchBox lang={lang} placeholder={t(lang, "search.placeholder")} label={t(lang, "search.label")} button={t(lang, "search.button")} />
          </Suspense>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ThemeSwitch toLight={t(lang, "theme.toLight")} toDark={t(lang, "theme.toDark")} />
          <LangSwitch lang={lang} label={t(lang, "lang.switch")} title={t(lang, "lang.switchLabel")} />
          <div className="hidden lg:block">
            <PdfButton lang={lang} compact />
          </div>
          <details className="relative lg:hidden">
            <summary className="btn !min-h-9 list-none border-white/30 bg-white/10 !px-2.5 text-white hover:bg-white/20" aria-label={t(lang, "nav.menu")}>
              <span aria-hidden>☰</span>
              <span className="sr-only sm:not-sr-only">{t(lang, "nav.menu")}</span>
            </summary>
            <nav className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl bg-surface p-2 text-slate-900 shadow-xl ring-1 ring-slate-200" aria-label={t(lang, "nav.menu")}>
              <div className="p-2 md:hidden">
                <Suspense>
                  <SearchBox lang={lang} placeholder={t(lang, "search.placeholder")} label={t(lang, "search.label")} button={t(lang, "search.button")} />
                </Suspense>
              </div>
              <ul>
                {[...MAIN_NAV, ...MORE_NAV].map(([href, key]) => (
                  <li key={href}>
                    <Link href={`/${lang}/${href}`} className="block rounded-lg px-3 py-2.5 text-slate-800 no-underline hover:bg-teal-50">
                      {t(lang, key)}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-t border-slate-200 p-2">
                <PdfButton lang={lang} />
                <p className="mt-1 text-xs text-slate-600">{t(lang, "pdf.short")}</p>
              </div>
            </nav>
          </details>
        </div>
      </div>
      <nav className="hidden border-t border-white/10 bg-deep-950/40 lg:block" aria-label={t(lang, "nav.menu")}>
        <ul className="mx-auto flex max-w-7xl flex-wrap gap-1 px-3 py-1 text-sm">
          {MAIN_NAV.map(([href, key]) => (
            <li key={href}>
              <Link href={`/${lang}/${href}`} className="block rounded-md px-3 py-1.5 text-white/90 no-underline hover:bg-white/10 hover:text-white">
                {t(lang, key)}
              </Link>
            </li>
          ))}
          <li className="ml-auto" />
          {MORE_NAV.map(([href, key]) => (
            <li key={href}>
              <Link href={`/${lang}/${href}`} className="block rounded-md px-2.5 py-1.5 text-white/70 no-underline hover:bg-white/10 hover:text-white">
                {t(lang, key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function Footer({ lang, dataVersion }: { lang: Lang; dataVersion: string }) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-surface">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm text-slate-600 sm:grid-cols-3">
        <div>
          <div className="font-semibold text-navy-900">{t(lang, "site.name")}</div>
          <p className="mt-1">{t(lang, "footer.safety")}</p>
          <p className="mt-1">{t(lang, "footer.made")}</p>
        </div>
        <ul className="space-y-1">
          {[...MAIN_NAV, ...MORE_NAV].map(([href, key]) => (
            <li key={href}>
              <Link href={`/${lang}/${href}`}>{t(lang, key)}</Link>
            </li>
          ))}
        </ul>
        <div>
          <PdfButton lang={lang} />
          <p className="mt-2">{t(lang, "pdf.note")}</p>
          <p className="mt-3 font-mono text-xs" data-testid="data-version">
            {t(lang, "footer.data", { v: dataVersion })}
          </p>
        </div>
      </div>
    </footer>
  );
}
