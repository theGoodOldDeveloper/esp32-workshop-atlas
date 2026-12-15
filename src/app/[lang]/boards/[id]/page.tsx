import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, boardById } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { Callout, OriginBadge, PageTitle, Section, StatusBadge } from "@/components/ui";
import { Pinout } from "@/components/client/Pinout";

export const dynamicParams = false;
export const generateStaticParams = () => catalog.boards.map((b) => ({ id: b.id }));
type P = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: P) {
  const { lang, id } = await params;
  const b = boardById(id);
  return isLang(lang) && b ? pageMeta(lang, `/boards/${id}`, b.name, l(lang, b.text.summary)) : {};
}

export default async function BoardPage({ params }: P) {
  const { lang: lg, id } = await params;
  const b = boardById(id);
  if (!b || !isLang(lg)) notFound();
  const lang: Lang = lg;
  const fam = catalog.families.find((f) => f.id === b.family);
  const po = b.pinout ? catalog.pinouts[b.pinout] : undefined;
  const interactive = po && po.interactive !== false;
  const tasks = catalog.tasks.filter((x) => x.boards?.includes(b.id));
  return (
    <article>
      <nav className="mb-3 text-sm">
        <Link href={`/${lang}/boards`}>← {t(lang, "boards.title")}</Link>
      </nav>
      <PageTitle title={b.name}>
        <div className="mt-2 flex flex-wrap gap-2">
          <OriginBadge lang={lang} origin={b.origin} page={b.page} />
          {b.reference && <span className="badge badge-ok">★ {t(lang, "boards.reference")}</span>}
          {b.status === "needs-check" && <span className="badge badge-warn">⚠ {t(lang, "cert.needs-check")}</span>}
        </div>
      </PageTitle>
      <p className="max-w-3xl">{l(lang, b.text.summary)}</p>
      <div className="mt-4 card overflow-x-auto">
        <table className="tbl">
          <tbody>
            <tr>
              <th scope="row">{t(lang, "boards.family")}</th>
              <td>
                {fam?.name} {fam && `· ${fam.cpu} · ${fam.mhz} MHz`}
              </td>
            </tr>
            <tr>
              <th scope="row">{t(lang, "boards.radios")}</th>
              <td>{(b.radios ?? fam?.radios ?? []).map((r) => catalog.radios[r]?.[lang] ?? r).join(", ")}</td>
            </tr>
            <tr>
              <th scope="row">{t(lang, "boards.esphomeBoard")}</th>
              <td>
                <code>board: {b.esphome.board}</code> · <code>variant: {b.esphome.variant}</code> <StatusBadge lang={lang} st={b.esphome.st as "ver"} />
              </td>
            </tr>
            {b.usb && (
              <tr>
                <th scope="row">{t(lang, "boards.usb")}</th>
                <td>{b.usb}</td>
              </tr>
            )}
            {b.flash && (
              <tr>
                <th scope="row">{t(lang, "boards.flash")}</th>
                <td>{b.flash}</td>
              </tr>
            )}
            {b.psram !== undefined && (
              <tr>
                <th scope="row">{t(lang, "boards.psram")}</th>
                <td>{typeof b.psram === "boolean" ? t(lang, b.psram ? "common.yes" : "common.no") : b.psram}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Callout kind="warn" title={t(lang, "boards.limits")}>
        <p>{l(lang, b.text.limits)}</p>
      </Callout>
      {b.text.example && (
        <Callout kind="info" title={t(lang, "boards.example")}>
          <p>{l(lang, b.text.example)}</p>
        </Callout>
      )}

      <Section id="pinout" title={t(lang, "boards.pinout")}>
        {interactive && po ? (
          <>
            <Suspense>
              <Pinout p={po} lang={lang} />
            </Suspense>
            <p className="mt-3">
              <Link className="btn" href={`/${lang}/planner?board=${b.id}`}>
                🔌 {t(lang, "nav.planner")}
              </Link>
            </p>
          </>
        ) : (
          <Callout kind="warn" title={t(lang, "planner.needsCheck")}>
            <p>{t(lang, "boards.noPinout")}</p>
          </Callout>
        )}
      </Section>

      {b.keyPins && b.keyPins.length > 0 && (
        <Section id="keypins" title={t(lang, "boards.keyPins")}>
          <ul className="flex flex-wrap gap-2">
            {b.keyPins.map(([name, gpio], i) => (
              <li key={i} className="chip">
                {name}: <span className="font-mono">GPIO{gpio}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {tasks.length > 0 && (
        <Section id="tasks" title={t(lang, "tasks.title")}>
          <ul className="flex flex-wrap gap-2">
            {tasks.map((x) => (
              <li key={x.id}>
                <Link href={`/${lang}/tasks/${x.id}`} className="chip no-underline">
                  {l(lang, x.title)}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section id="sources" title={t(lang, "module.sources")}>
        <ul className="space-y-1 text-sm">
          {b.page && (
            <li>
              📘 <Link href={`/${lang}/guide/${b.page}`}>{t(lang, "guide.page", { p: b.page })}</Link>
            </li>
          )}
          {b.src.map((s) => (
            <li key={s.u} className="flex flex-wrap items-center gap-2">
              <a href={s.u} target="_blank" rel="noopener noreferrer">
                {s.t}
              </a>
              <StatusBadge lang={lang} st={s.st} />
            </li>
          ))}
        </ul>
      </Section>
    </article>
  );
}
