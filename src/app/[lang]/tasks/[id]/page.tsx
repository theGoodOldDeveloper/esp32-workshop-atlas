import Link from "next/link";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, moduleById, taskById, boardById, projectById } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { Callout, LogicBadge, OriginBadge, PageTitle, Section, supplyText } from "@/components/ui";
import { rankForTask } from "@/lib/tasks";

export const dynamicParams = false;
export const generateStaticParams = () => catalog.tasks.map((x) => ({ id: x.id }));
type P = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: P) {
  const { lang, id } = await params;
  const task = taskById(id);
  return isLang(lang) && task ? pageMeta(lang, `/tasks/${id}`, l(lang, task.title), l(lang, task.why)) : {};
}

export default async function TaskPage({ params }: P) {
  const { lang: lg, id } = await params;
  const task = taskById(id);
  if (!task || !isLang(lg)) notFound();
  const lang: Lang = lg;
  const ranked = rankForTask(task, catalog.modules);
  const project = task.project ? projectById(task.project) : undefined;
  return (
    <article>
      <nav className="mb-3 text-sm">
        <Link href={`/${lang}/tasks`}>← {t(lang, "tasks.title")}</Link>
      </nav>
      <PageTitle title={l(lang, task.title)} />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card p-4">
          <h2 className="text-sm font-semibold text-teal-600 uppercase">{t(lang, "tasks.why")}</h2>
          <p className="mt-1">{l(lang, task.why)}</p>
        </div>
        <Callout kind="warn" title={t(lang, "tasks.limits")}>
          <p>{l(lang, task.limits)}</p>
        </Callout>
      </div>
      {project && (
        <p className="mt-3">
          <Link className="btn btn-primary" href={`/${lang}/projects/${project.id}`}>
            🛠 {t(lang, "tasks.project")}: {l(lang, project.title)}
          </Link>
        </p>
      )}
      {ranked.length > 0 && (
        <Section id="best" title={t(lang, "tasks.best")}>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.slice(0, 12).map(({ id: mid }, i) => {
              const m = moduleById(mid)!;
              return (
                <li key={mid} className="card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/${lang}/modules/${mid}`} className="font-semibold">
                      <span className="mr-1 text-slate-400">{i + 1}.</span>
                      {m.names[lang]}
                    </Link>
                    <OriginBadge lang={lang} origin={m.origin} page={m.page} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-700">{m.text.description[lang]}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span>{supplyText(lang, m)}</span>
                    <LogicBadge lang={lang} logic={m.logic} />
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="mt-3">
            <Link href={`/${lang}/modules?task=${task.id}`}>{t(lang, "search.all")} →</Link>
          </p>
        </Section>
      )}
      {task.boards && task.boards.length > 0 && (
        <Section id="boards" title={t(lang, "tasks.boards")}>
          <ul className="flex flex-wrap gap-2">
            {task.boards.map((b) => (
              <li key={b}>
                <Link href={`/${lang}/boards/${b}`} className="chip no-underline">
                  {boardById(b)?.name ?? b}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}
