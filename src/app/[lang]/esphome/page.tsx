import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, moduleById } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { Callout, PageTitle } from "@/components/ui";
import { CopyButton } from "@/components/client/CopyButton";
import { ValidationBadge, ValidationText } from "@/components/Validation";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/esphome", t(lang, "esphome.title"), t(lang, "esphome.intro")) : {};
}

export default async function EsphomePage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const pub = catalog.examples.filter((e) => e.kind === "publication");
  const proj = catalog.examples.filter((e) => e.kind === "project");
  const group = (title: string, list: typeof pub) => (
    <section className="mt-8">
      <h2 className="mb-3 text-xl font-semibold text-navy-900">{title}</h2>
      <ul className="space-y-6">
        {list.map((e) => (
          <li key={e.id} id={e.id} className="card scroll-mt-28 p-4" data-example={e.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-navy-900">{l(lang, e.title)}</h3>
                <div className="mt-1 flex flex-wrap gap-2">
                  {e.page ? (
                    <Link href={`/${lang}/guide/${e.page}`} className="badge badge-info no-underline">
                      📘 {t(lang, "esphome.fromPublication", { p: e.page })}
                    </Link>
                  ) : (
                    <Link href={`/${lang}/projects/${e.id}`} className="badge badge-research no-underline">
                      🛠 {t(lang, "esphome.fromProject")} {e.id}
                    </Link>
                  )}
                  <ValidationBadge lang={lang} v={e.validation} />
                </div>
              </div>
              <CopyButton text={e.yaml} label={t(lang, "esphome.copy")} done={t(lang, "esphome.copied")} />
            </div>
            <p className="mt-2 text-slate-700">{l(lang, e.intro)}</p>
            {e.needsBase && <p className="mt-1 text-sm text-warn-700">ℹ {t(lang, "esphome.needsBase")}</p>}
            <pre className="code mt-3 max-h-[28rem]">{e.yaml}</pre>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {e.setup[lang] && (
                <div>
                  <h4 className="font-semibold">{t(lang, "esphome.setup")}</h4>
                  <p className="text-sm text-slate-700">{l(lang, e.setup)}</p>
                </div>
              )}
              {e.verify[lang] && (
                <div>
                  <h4 className="font-semibold">{t(lang, "esphome.verify")}</h4>
                  <p className="text-sm text-slate-700">{l(lang, e.verify)}</p>
                </div>
              )}
            </div>
            {e.modules.length > 0 && (
              <p className="mt-2 flex flex-wrap items-center gap-1 text-sm">
                {t(lang, "esphome.dependencies")}:
                {e.modules.map((id) => (
                  <Link key={id} href={`/${lang}/modules/${id}`} className="chip no-underline">
                    {moduleById(id)?.name ?? id}
                  </Link>
                ))}
              </p>
            )}
            {e.links.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-3 text-sm">
                {e.links.map((x) => (
                  <li key={x.url}>
                    <a href={x.url} target="_blank" rel="noopener noreferrer">
                      ↗ {x.text}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <ValidationText lang={lang} v={e.validation} />
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <>
      <PageTitle title={t(lang, "esphome.title")} intro={t(lang, "esphome.intro")} />
      <Callout kind="info">{t(lang, "esphome.secrets")}</Callout>
      <p className="text-sm text-slate-600">{t(lang, "about.esphome", { v: catalog.meta.esphomePinned })}</p>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm" aria-label={t(lang, "guide.contents")}>
        {[...pub, ...proj].map((e) => (
          <a key={e.id} href={`#${e.id}`} className="chip no-underline">
            {e.page ? `${e.page}.` : e.id} {l(lang, e.title).split(" • ")[0]}
          </a>
        ))}
      </nav>
      {group(t(lang, "guide.publicationContent"), pub)}
      {group(t(lang, "projects.title"), proj)}
    </>
  );
}
