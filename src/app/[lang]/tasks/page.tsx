import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, moduleById } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle } from "@/components/ui";
import { rankForTask } from "@/lib/tasks";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/tasks", t(lang, "tasks.title"), t(lang, "tasks.intro")) : {};
}

export default async function TasksPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return (
    <>
      <PageTitle title={t(lang, "tasks.title")} intro={t(lang, "tasks.intro")} />
      <ul className="grid gap-4 md:grid-cols-2">
        {catalog.tasks.map((task) => {
          const top = rankForTask(task, catalog.modules).slice(0, 4);
          return (
            <li key={task.id} className="card flex flex-col p-4">
              <h2 className="text-lg font-semibold">
                <Link href={`/${lang}/tasks/${task.id}`} className="text-navy-900">
                  {l(lang, task.title)}
                </Link>
              </h2>
              <p className="mt-1 text-sm text-slate-700">{l(lang, task.why)}</p>
              {top.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1 text-sm">
                  {top.map(({ id }) => (
                    <Link key={id} href={`/${lang}/modules/${id}`} className="chip no-underline">
                      {moduleById(id)?.name}
                    </Link>
                  ))}
                </p>
              )}
              {task.project && (
                <p className="mt-auto pt-3 text-sm">
                  <Link href={`/${lang}/projects/${task.project}`}>🛠 {t(lang, "tasks.project")}</Link>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
