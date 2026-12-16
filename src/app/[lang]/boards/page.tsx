import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { PageTitle, Section } from "@/components/ui";
import { Suspense } from "react";
import { HwExplorer } from "@/components/client/HwExplorer";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/boards", t(lang, "boards.title"), t(lang, "boards.intro")) : {};
}

export default async function BoardsPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const boards = [...catalog.boards].sort((a, b) => Number(!!b.reference) - Number(!!a.reference) || Number(!!b.pinout) - Number(!!a.pinout) || (a.page ?? 99) - (b.page ?? 99) || a.name.localeCompare(b.name));
  return (
    <>
      <PageTitle title={t(lang, "boards.title")} intro={t(lang, "boards.intro")} />
      <Section id="list" title={t(lang, "boards.list")}>
        <Suspense fallback={<p aria-busy="true">{t(lang, "search.loading")}</p>}>
          <HwExplorer lang={lang} mode="boards" />
        </Suspense>
        <noscript>
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((b) => (
              <li key={b.id}>
                <Link href={`/${lang}/boards/${b.id}`}>{b.name}</Link> {b.code && <span className="font-mono text-xs">{b.code}</span>}
              </li>
            ))}
          </ul>
        </noscript>
      </Section>
      <Section id="families" title={t(lang, "boards.families")}>
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{t(lang, "boards.family")}</th>
                <th scope="col">{t(lang, "boards.cpu")}</th>
                <th scope="col">{t(lang, "boards.mhz")}</th>
                <th scope="col">{t(lang, "boards.radios")}</th>
                <th scope="col">{t(lang, "boards.use")}</th>
                <th scope="col">ESPHome</th>
              </tr>
            </thead>
            <tbody>
              {catalog.families.map((f) => (
                <tr key={f.id}>
                  <th scope="row" className="font-semibold">
                    {f.name}
                  </th>
                  <td>{f.cpu}</td>
                  <td className="tabular-nums">{f.mhz}</td>
                  <td>{f.radios.map((r) => catalog.radios[r]?.[lang] ?? r).join(", ")}</td>
                  <td>{l(lang, f.use)}</td>
                  <td className="font-mono text-xs">{f.esphome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          📘 <Link href={`/${lang}/guide/5`}>{t(lang, "guide.page", { p: 5 })}</Link>
        </p>
      </Section>
    </>
  );
}
