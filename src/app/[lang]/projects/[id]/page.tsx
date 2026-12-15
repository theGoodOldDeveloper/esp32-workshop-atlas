import Link from "next/link";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, moduleById, projectById, taskById } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { Callout, DiffBadge, PageTitle, Section } from "@/components/ui";
import { CopyButton } from "@/components/client/CopyButton";
import { ValidationBadge, ValidationText } from "@/components/Validation";

export const dynamicParams = false;
export const generateStaticParams = () => catalog.projects.map((p) => ({ id: p.id }));
type P = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: P) {
  const { lang, id } = await params;
  const p = projectById(id);
  return isLang(lang) && p ? pageMeta(lang, `/projects/${id}`, l(lang, p.title), l(lang, p.goal)) : {};
}

export default async function ProjectPage({ params }: P) {
  const { lang: lg, id } = await params;
  const p = projectById(id);
  if (!p || !isLang(lg)) notFound();
  const lang: Lang = lg;
  const task = taskById(p.task);
  return (
    <article>
      <nav className="mb-3 text-sm">
        {task ? <Link href={`/${lang}/tasks/${task.id}`}>← {l(lang, task.title)}</Link> : <Link href={`/${lang}/tasks`}>← {t(lang, "tasks.title")}</Link>}
      </nav>
      <PageTitle title={l(lang, p.title)}>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="badge badge-muted font-mono">{p.id}</span>
          <DiffBadge lang={lang} d={p.difficulty} />
          <ValidationBadge lang={lang} v={p.validation} />
          {p.pages.map((pg) => (
            <Link key={pg} href={`/${lang}/guide/${pg}`} className="badge badge-info no-underline">
              📘 {t(lang, "guide.page", { p: pg })}
            </Link>
          ))}
        </div>
      </PageTitle>
      <div className="card p-4">
        <h2 className="text-sm font-semibold text-teal-600 uppercase">{t(lang, "projects.goal")}</h2>
        <p className="mt-1">{l(lang, p.goal)}</p>
      </div>
      {p.safety && <Callout kind="warn" title={t(lang, "projects.safety")}>{l(lang, p.safety)}</Callout>}

      <Section id="bom" title={t(lang, "projects.bom")}>
        <ul className="space-y-1">
          {p.modules.map((x) => {
            const m = moduleById(x.id);
            return (
              <li key={x.id}>
                {x.qty} × <Link href={`/${lang}/modules/${x.id}`}>{m?.names[lang] ?? x.id}</Link>
                {x.optional && <span className="badge badge-muted ml-2">{t(lang, "projects.optional")}</span>}
              </li>
            );
          })}
          {p.bom.map((b, i) => (
            <li key={`b${i}`}>• {l(lang, b)}</li>
          ))}
        </ul>
      </Section>

      <Section id="wiring" title={t(lang, "projects.wiring")}>
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{t(lang, "module.modulePin")}</th>
                <th scope="col">{t(lang, "module.boardPin")}</th>
                <th scope="col">{t(lang, "module.condition")}</th>
              </tr>
            </thead>
            <tbody>
              {p.wiring.map(([a, b, c], i) => (
                <tr key={i}>
                  <td className="font-mono">{a}</td>
                  <td className="font-mono">{b}</td>
                  <td>{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {p.wiringNote && <p className="mt-2 text-sm text-slate-700">ℹ {l(lang, p.wiringNote)}</p>}
        <p className="mt-3">
          <Link className="btn" href={`/${lang}/planner?project=${p.id}`}>
            🔌 {t(lang, "projects.openPlanner")}
          </Link>
        </p>
      </Section>

      <Section id="yaml" title={t(lang, "projects.yaml")}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <code className="text-sm">{p.yaml}</code>
          <CopyButton text={p.yamlText} label={t(lang, "esphome.copy")} done={t(lang, "esphome.copied")} />
        </div>
        <pre className="code max-h-[36rem]">{p.yamlText}</pre>
        <ValidationText lang={lang} v={p.validation} />
        <p className="mt-2 text-sm text-slate-700">{t(lang, "esphome.secrets")}</p>
        <h3 className="mt-4 mb-1 font-semibold">{t(lang, "esphome.entities")}</h3>
        <ul className="flex flex-wrap gap-2">
          {p.entities.map((e) => (
            <li key={e} className="chip font-mono text-xs">
              {e}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="ha" title={t(lang, "projects.ha")}>
        <ol className="list-decimal space-y-1 pl-5">
          {p.ha.steps[lang].map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        {p.ha.automation && (
          <>
            <div className="mt-3 flex items-center justify-between">
              <h3 className="font-semibold">{t(lang, "projects.automation")}</h3>
              <CopyButton text={p.ha.automation} label={t(lang, "esphome.copy")} done={t(lang, "esphome.copied")} />
            </div>
            <pre className="code mt-2">{p.ha.automation}</pre>
          </>
        )}
      </Section>

      <Section id="checks" title={t(lang, "projects.checks")}>
        <ol className="list-decimal space-y-1 pl-5">
          {p.checks[lang].map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </Section>

      <Section id="faults" title={t(lang, "projects.faults")}>
        <dl className="space-y-2">
          {p.faults.map((f, i) => (
            <div key={i} className="card p-3">
              <dt className="font-semibold">🩺 {l(lang, f.s)}</dt>
              <dd className="text-slate-700">→ {l(lang, f.f)}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <div className="mt-8 grid gap-3 md:grid-cols-2">
        <div className="card p-4">
          <h2 className="font-semibold">{t(lang, "projects.placement")}</h2>
          <p className="mt-1 text-slate-700">{l(lang, p.placement)}</p>
        </div>
        <div className="card p-4">
          <h2 className="font-semibold">{t(lang, "projects.enclosure")}</h2>
          <p className="mt-1 text-slate-700">{l(lang, p.enclosure)}</p>
        </div>
      </div>
    </article>
  );
}
