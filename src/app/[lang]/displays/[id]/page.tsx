import Link from "next/link";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { l, isLang, t } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { Callout, PageTitle, Section, StatusBadge } from "@/components/ui";
import { Illustration, LinksList, MechBlock, displayRows } from "@/components/Hardware";
import { hwValue } from "@/lib/hw-labels";

export const dynamicParams = false;
export const generateStaticParams = () => catalog.displays.map((d) => ({ id: d.id }));
type P = { params: Promise<{ lang: string; id: string }> };
const byId = (id: string) => catalog.displays.find((d) => d.id === id);

export async function generateMetadata({ params }: P) {
  const { lang, id } = await params;
  const d = byId(id);
  return isLang(lang) && d ? pageMeta(lang, `/displays/${id}`, d.name, l(lang, d.text.summary)) : {};
}

export default async function DisplayPage({ params }: P) {
  const { lang: lg, id } = await params;
  const d = byId(id);
  if (!d || !isLang(lg)) notFound();
  const lang: Lang = lg;
  const L = (en: string, hu: string) => (lang === "hu" ? hu : en);
  const famName = (x: string) => catalog.families.find((f) => f.id === x)?.name ?? x;
  const siblings = d.code ? catalog.displays.filter((x) => x.code === d.code && x.id !== d.id) : [];
  return (
    <article>
      <nav className="mb-3 text-sm">
        <Link href={`/${lang}/displays`}>← {t(lang, "displays.title")}</Link>
      </nav>
      <PageTitle title={d.name}>
        <div className="mt-2 flex flex-wrap gap-2">
          {d.code && <span className="badge badge-info font-mono">{d.code}</span>}
          <span className="badge badge-muted">{hwValue(lang, "kind", d.kind)}</span>
          {d.page && <span className="badge badge-info">📘 {t(lang, "guide.page", { p: d.page })}</span>}
          <span className="badge badge-warn">{L("touch not tested", "érintés nem tesztelt")}</span>
        </div>
      </PageTitle>
      <p className="max-w-3xl">{l(lang, d.text.summary)}</p>
      {d.hostRequired && (
        <Callout kind="info" title={L("Host", "Gazda")}>
          <p>{l(lang, d.hostRequired)}</p>
        </Callout>
      )}
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto]">
        <div className="card overflow-x-auto">
          <table className="tbl">
            <tbody>
              {displayRows(lang, d, famName).map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td className={v === "?" ? "text-slate-500 italic" : ""}>{v === "?" ? L("unknown", "ismeretlen") : v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.illustration && d.code && <Illustration lang={lang} src={d.illustration} code={d.code} name={d.name} />}
      </div>
      {d.text.limits && (
        <Callout kind="warn" title={t(lang, "boards.limits")}>
          <p>{l(lang, d.text.limits)}</p>
        </Callout>
      )}
      {d.note && d.note.en !== d.text.summary.en && (
        <Callout kind="info" title={L("Publication note", "A kiadvány megjegyzése")}>
          <p>{l(lang, d.note)}</p>
        </Callout>
      )}
      {d.board && (
        <p className="mt-3">
          <Link className="btn" href={`/${lang}/boards/${d.board}`}>
            🧩 {L("Board sheet (SoC, radios, pins)", "Panel-adatlap (SoC, rádiók, lábak)")}
          </Link>
        </p>
      )}
      {siblings.length > 0 && (
        <Section id="skus" title={L("Other SKUs with the same code", "Azonos kódú további változatok")}>
          <ul className="flex flex-wrap gap-2">
            {siblings.map((s) => (
              <li key={s.id}>
                <Link href={`/${lang}/displays/${s.id}`} className="chip no-underline">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section id="mounting" title={t(lang, "nav.mounting")}>
        <MechBlock lang={lang} mech={d.mech} outline={d.outlineMm} />
        <p className="mt-2 text-sm">
          📐 <Link href={`/${lang}/mounting${d.outlineMm?.[0] && d.outlineMm?.[1] ? `?w=${d.outlineMm[0]}&h=${d.outlineMm[1]}&from=${d.id}` : ""}#gap`}>{L("Gap calculator for a test piece", "Réskalkulátor próbatesthez")}</Link>
        </p>
      </Section>
      <Section id="sources" title={t(lang, "module.sources")}>
        <LinksList lang={lang} links={d.links} />
        {d.profileReference && (
          <p className="mt-2 text-sm">
            ESPHome:{" "}
            <a href={d.profileReference} target="_blank" rel="noopener noreferrer">
              {d.profileReference.replace(/^https:\/\//, "")}
            </a>
          </p>
        )}
        <ul className="mt-2 space-y-1 text-sm">
          {d.src.map((s) => (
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
