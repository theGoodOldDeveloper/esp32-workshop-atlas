import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { OriginBadge, PageTitle, Section } from "@/components/ui";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/boards", t(lang, "boards.title"), t(lang, "boards.intro")) : {};
}

export default async function BoardsPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const famName = (id: string) => catalog.families.find((f) => f.id === id)?.name ?? id;
  const boards = [...catalog.boards].sort((a, b) => Number(!!b.reference) - Number(!!a.reference) || Number(!!b.pinout) - Number(!!a.pinout) || (a.page ?? 99) - (b.page ?? 99) || a.name.localeCompare(b.name));
  return (
    <>
      <PageTitle title={t(lang, "boards.title")} intro={t(lang, "boards.intro")} />
      <Section id="list" title={t(lang, "boards.list")}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map((b) => (
            <li key={b.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/${lang}/boards/${b.id}`} className="font-semibold text-navy-900">
                  {b.name}
                </Link>
                <OriginBadge lang={lang} origin={b.origin} page={b.page} />
              </div>
              <p className="mt-1 text-sm text-slate-700">{l(lang, b.text.summary)}</p>
              <p className="mt-auto flex flex-wrap gap-1 pt-2 text-xs">
                <span className="badge badge-muted">{famName(b.family)}</span>
                {b.reference && <span className="badge badge-ok">★ {t(lang, "boards.reference")}</span>}
                {b.pinout && catalog.pinouts[b.pinout]?.interactive !== false && <span className="badge badge-info">🔌 {t(lang, "boards.pinout")}</span>}
                {b.status === "needs-check" && <span className="badge badge-warn">⚠ {t(lang, "cert.needs-check")}</span>}
              </p>
            </li>
          ))}
        </ul>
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
