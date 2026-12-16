import Link from "next/link";
import { notFound } from "next/navigation";
import type { Lang, Module } from "@/lib/types";
import { t, l, isLang, fmtNum } from "@/lib/i18n";
import { catalog, moduleById, boardById, guide, LOCAL_PDF } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { CertBadge, DiffBadge, LogicBadge, OriginBadge, StatusBadge, Section, Callout, fmtParam, supplyText } from "@/components/ui";
import { ZoomImage } from "@/components/client/ZoomImage";
import { Illustration } from "@/components/Hardware";

const PATHS = [
  ["esphome", "ESPHome (native API)"],
  ["zha", "ZHA"],
  ["z2m", "Zigbee2MQTT"],
  ["mqtt", "MQTT"],
  ["matter", "Matter"],
  ["homekit", "HomeKit"],
] as const;

/** Integration paths are shown separately; null = not verified (never "no"). */
function IntegrationBlock({ lang, m }: { lang: "en" | "hu"; m: Module }) {
  const H = lang === "hu";
  const ig = m.integration;
  return (
    <section className="mt-6 grid gap-4 md:grid-cols-2" aria-label={H ? "Home Assistant-kapcsolat" : "Home Assistant integration"}>
      {ig && (
        <div className="card p-4">
          <h2 className="font-semibold text-navy-900">{H ? "Út a Home Assistantig" : "Paths into Home Assistant"}</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {PATHS.map(([k, label]) => {
              const v = ig[k];
              return (
                <li key={k} className="flex items-center justify-between gap-2">
                  <span>{label}</span>
                  <span className={`badge ${v === true ? "badge-ok" : v === false ? "badge-muted" : "badge-warn"}`}>{v === true ? (H ? "igen" : "yes") : v === false ? (H ? "nem" : "no") : H ? "nincs ellenőrizve" : "not verified"}</span>
                </li>
              );
            })}
            {ig.vendorApp && (
              <li className="flex items-center justify-between gap-2">
                <span>{H ? "Gyártói alkalmazás" : "Vendor app"}</span>
                <span className="badge badge-muted">{ig.vendorApp}</span>
              </li>
            )}
          </ul>
          {ig.notes && <p className="mt-2 text-sm text-slate-700">{ig.notes[lang]}</p>}
        </div>
      )}
      <div className="card space-y-3 p-4 text-sm">
        {m.haExample && (
          <div>
            <h2 className="font-semibold text-navy-900">{H ? "Példa Home Assistantban" : "Home Assistant example"}</h2>
            <p className="mt-1">{m.haExample[lang]}</p>
          </div>
        )}
        {m.check && (
          <div>
            <h2 className="font-semibold text-navy-900">✓ {H ? "Ellenőrzési lépés" : "Verification step"}</h2>
            <p className="mt-1">{m.check[lang]}</p>
          </div>
        )}
        {m.esphomeDoc && (
          <p>
            📗{" "}
            <a href={m.esphomeDoc} target="_blank" rel="noopener noreferrer">
              {H ? "ESPHome-dokumentáció" : "ESPHome documentation"} ↗
            </a>
          </p>
        )}
        {m.depth === "brief" && <p className="text-slate-600">{H ? "Rövid kutatási lap: a hiányzó adat ismeretlen, nem nulla." : "Brief research sheet: a missing value is unknown, not zero."}</p>}
      </div>
    </section>
  );
}
import { ModuleActions, ModuleNote } from "@/components/client/ModuleActions";
import { CopyButton } from "@/components/client/CopyButton";

export const dynamicParams = false;
export const generateStaticParams = () => catalog.modules.map((m) => ({ id: m.id }));

type P = { params: Promise<{ lang: string; id: string }> };
export async function generateMetadata({ params }: P) {
  const { lang, id } = await params;
  const m = moduleById(id);
  if (!isLang(lang) || !m) return {};
  return pageMeta(lang, `/modules/${id}`, `${m.names[lang]} (${m.id})`, m.text.description[lang]);
}

function wiringBlock(lang: Lang, m: Module) {
  const ref = boardById(m.wiring.refBoard);
  if (m.wiring.status === "needs-check" || m.wiring.pins.length === 0)
    return (
      <Callout kind="warn" title={t(lang, "module.wiringNeedsCheck")}>
        {m.wiring.reason && <p>{l(lang, m.wiring.reason)}</p>}
        {m.wiring.note && <p>{l(lang, m.wiring.note)}</p>}
      </Callout>
    );
  return (
    <>
      <p className="mb-2 text-sm text-slate-700">
        {t(lang, "module.wiringRef", { board: ref?.name ?? m.wiring.refBoard })}{" "}
        {m.wiring.status === "publication" ? <StatusBadge lang={lang} st="pub" /> : <span className="badge badge-research">🔬 {t(lang, "origin.research")}</span>}
      </p>
      {m.wiring.status === "typical" && <Callout kind="info">{t(lang, "module.wiringTypical")}</Callout>}
      <div className="card overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th scope="col">{t(lang, "module.modulePin")}</th>
              <th scope="col" aria-hidden></th>
              <th scope="col">{t(lang, "module.boardPin")}</th>
              <th scope="col">{t(lang, "module.condition")}</th>
            </tr>
          </thead>
          <tbody>
            {m.wiring.pins.map((p, i) => (
              <tr key={i}>
                <td className="font-mono font-semibold">{l(lang, p.module)}</td>
                <td aria-hidden className="text-slate-400">
                  →
                </td>
                <td className="font-mono">{p.board}</td>
                <td className="text-slate-700">{p.cond ? l(lang, p.cond) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {m.wiring.note && <p className="mt-2 text-sm text-slate-700">ℹ {l(lang, m.wiring.note)}</p>}
    </>
  );
}

export default async function ModulePage({ params }: P) {
  const { lang: lg, id } = await params;
  const m = moduleById(id);
  if (!m || !isLang(lg)) notFound();
  const lang: Lang = lg;
  const tax = catalog.taxonomy;
  const keys = catalog.params.keys;
  const figure = guide.figures.find((f) => f.module === m.id) ?? (m.fig !== null ? guide.figures.find((f) => f.img === m.fig) : undefined);
  const examples = catalog.examples.filter((e) => e.modules.includes(m.id));
  const projects = catalog.projects.filter((p) => p.modules.some((x) => x.id === m.id));
  const relName = (rid?: string) => (rid ? moduleById(rid) : undefined);
  const corrections = catalog.corrections.filter((c) => c.scope === m.id);

  return (
    <article>
      <nav className="mb-3 text-sm" aria-label="breadcrumb">
        <Link href={`/${lang}/modules`}>← {t(lang, "module.back")}</Link>
      </nav>
      <header className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-slate-500">{m.id}</span>
          <OriginBadge lang={lang} origin={m.origin} page={m.page} />
          <CertBadge lang={lang} c={m.certainty} />
          <DiffBadge lang={lang} d={m.difficulty} />
          <span className="badge badge-muted">{tax.categories[m.category]?.[lang]}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">{m.names[lang]}</h1>
        {m.kind === "carrier" && m.chip && m.carrierName && <p className="mt-1 text-slate-700">{t(lang, "module.carrier", { carrier: m.carrierName, chip: m.chip })}</p>}
        <div className="mt-3">
          <ModuleActions
            id={m.id}
            lang={lang}
            labels={{
              favorite: t(lang, "module.favorite"),
              unfavorite: t(lang, "module.unfavorite"),
              compare: t(lang, "module.compare"),
              inCompare: t(lang, "module.inCompare"),
              planner: t(lang, "module.openInPlanner"),
              note: t(lang, "module.note"),
              notePlaceholder: t(lang, "module.notePlaceholder"),
              compareOpen: t(lang, "nav.compare"),
            }}
          />
        </div>
      </header>

      {/* 1. decision summary: what for / when another / needs / key warning */}
      <div className="grid gap-3 md:grid-cols-2" data-testid="summary">
        <div className="card p-4">
          <h2 className="text-sm font-semibold tracking-wide text-teal-600 uppercase">{t(lang, "module.whatFor")}</h2>
          <p className="mt-1">{l(lang, m.text.description)}</p>
          {m.text.application[lang] && (
            <p className="mt-2 text-sm text-slate-700">
              <span className="font-semibold">🏠 {t(lang, "module.application")}: </span>
              {l(lang, m.text.application)}
            </p>
          )}
        </div>
        <div className="card p-4">
          <h2 className="text-sm font-semibold tracking-wide text-teal-600 uppercase">{t(lang, "module.whenOther")}</h2>
          <p className="mt-1">{m.other ? l(lang, m.other) : "–"}</p>
        </div>
        <div className="card p-4">
          <h2 className="text-sm font-semibold tracking-wide text-teal-600 uppercase">{t(lang, "module.needs")}</h2>
          <p className="mt-1">{m.needs ? l(lang, m.needs) : m.bus.map((b) => tax.buses[b]?.[lang]).join(", ")}</p>
          <p className="mt-2 flex flex-wrap gap-2 text-sm">
            <span>
              {t(lang, "elec.supply")}: <strong>{supplyText(lang, m)}</strong>
            </span>
            <LogicBadge lang={lang} logic={m.logic} />
          </p>
        </div>
        <div className="rounded-xl border-2 border-warn-700/40 bg-warn-50 p-4" role="note">
          <h2 className="text-sm font-semibold tracking-wide text-warn-700 uppercase">⚠ {t(lang, "module.warning")}</h2>
          <p className="mt-1 text-slate-900">{l(lang, m.text.caution)}</p>
          {m.logicNote && <p className="mt-2 text-sm text-slate-800">{l(lang, m.logicNote)}</p>}
        </div>
      </div>

      {figure && (
        <div className="mt-4 max-w-xl">
          <ZoomImage
            src={`/figures/${lang}/${figure.file}`}
            alt={figure.alt[lang]}
            width={figure.w[lang]}
            height={figure.h[lang]}
            caption={`${figure.caption[lang]} – ${t(lang, "guide.page", { p: figure.page })}`}
            zoomLabel={t(lang, "guide.zoom")}
            closeLabel={t(lang, "common.close")}
          />
        </div>
      )}

      {m.drawing && (
        <div className="mt-4">
          <Illustration lang={lang} src={m.drawing} code={m.id} name={m.name} caption={`${m.id} · ${lang === "hu" ? "bekötési ábra a kiadványból (2. kiadás); a feltételek a lap szövegében" : "wiring figure from the publication (edition 2); conditions are in the sheet text"}`} />
        </div>
      )}
      {(m.integration || m.haExample || m.check || m.esphomeDoc) && <IntegrationBlock lang={lang} m={m} />}

      {/* 2. parameters */}
      <Section id="params" title={t(lang, "module.params")}>
        <div className="card overflow-x-auto">
          <table className="tbl" data-testid="params">
            <tbody>
              <tr>
                <th scope="row">{t(lang, "elec.supply")}</th>
                <td>{supplyText(lang, m)}</td>
                <td>{m.supply ? <StatusBadge lang={lang} st={m.supply.st} /> : <StatusBadge lang={lang} st={m.supplyState === "na" ? "na" : "unknown"} />}</td>
              </tr>
              <tr>
                <th scope="row">{t(lang, "elec.logic")}</th>
                <td>{t(lang, m.logic === "3.3" ? "elec.logic.3.3" : m.logic === "5" ? "elec.logic.5" : "elec.logic.unknown")}</td>
                <td>{m.logic === "unknown" ? <StatusBadge lang={lang} st="unknown" /> : null}</td>
              </tr>
              <tr>
                <th scope="row">{t(lang, "facet.bus")}</th>
                <td colSpan={2}>{m.bus.map((b) => tax.buses[b]?.[lang] ?? b).join(", ")}</td>
              </tr>
              {m.addresses.length > 0 && (
                <tr>
                  <th scope="row">{t(lang, "module.addresses")}</th>
                  <td colSpan={2}>
                    <ul>
                      {m.addresses.map((a) => (
                        <li key={a.v}>
                          <span className="font-mono font-semibold">{a.v}</span>
                          {a.c && ` – ${l(lang, a.c)}`}
                          {a.default && <span className="badge badge-muted ml-1">{t(lang, "module.default")}</span>}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              )}
              <tr>
                <th scope="row">{t(lang, "facet.q")}</th>
                <td colSpan={2}>{m.q.map((x) => tax.quantities[x]?.[lang] ?? x).join(", ")}</td>
              </tr>
              {m.params.map((p) => {
                const def = keys[p.k];
                return (
                  <tr key={p.k}>
                    <th scope="row">{def ? def[lang] : p.k}</th>
                    <td>
                      {p.st === "unknown" || p.st === "na" || p.st === "unsupported" ? t(lang, `status.${p.st}`) : fmtParam(lang, p.v, def?.unit)}
                      {p.c && <span className="ml-1 text-sm text-slate-600">({l(lang, p.c)})</span>}
                    </td>
                    <td>
                      <StatusBadge lang={lang} st={p.st} title={catalog.params.statuses[p.st]?.[lang]} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {m.params.length === 0 && <p className="mt-2 text-sm text-slate-600">{t(lang, "module.noParams")}</p>}
        {m.variants.length > 0 && (
          <>
            <h3 className="mt-4 mb-2 font-semibold">{t(lang, "module.variants")}</h3>
            <ul className="space-y-1">
              {m.variants.map((v) => (
                <li key={v.id}>
                  <span className="font-semibold">{v.name}</span>
                  {v.n && ` – ${l(lang, v.n)}`}
                  {v.p?.map((p) => (
                    <span key={p.k} className="badge badge-muted ml-1">
                      {keys[p.k]?.[lang] ?? p.k}: {fmtParam(lang, p.v, keys[p.k]?.unit)}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      {/* 3. wiring */}
      <Section id="wiring" title={t(lang, "module.wiring")}>
        {wiringBlock(lang, m)}
      </Section>

      {/* 4. example */}
      <Section id="example" title={t(lang, "module.example")}>
        <p>
          {t(lang, "module.esphomePlatforms")}: {m.esphome.platforms.length ? m.esphome.platforms.map((p) => <code key={p} className="mr-1 rounded bg-slate-100 px-1.5 py-0.5 text-sm">{p}</code>) : "–"}{" "}
          <span className="badge badge-muted">{tax.esphomeSupport[m.esphome.support]?.[lang]}</span>
        </p>
        {m.esphome.note && <p className="mt-1 text-sm text-slate-700">{l(lang, m.esphome.note)}</p>}
        {examples.length > 0 && (
          <div className="mt-3 space-y-3">
            {examples.slice(0, 1).map((e) => (
              <div key={e.id} className="card p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/${lang}/esphome#${e.id}`} className="font-semibold">
                    {l(lang, e.title)}
                  </Link>
                  <CopyButton text={e.yaml} label={t(lang, "common.copy")} done={t(lang, "common.copied")} />
                </div>
                {e.needsBase && <p className="text-sm text-slate-600">{t(lang, "esphome.needsBase")}</p>}
                <pre className="code mt-2 max-h-80">{e.yaml}</pre>
              </div>
            ))}
            {examples.length > 1 && (
              <p className="text-sm">
                {t(lang, "module.examplesUsing")}:{" "}
                {examples.slice(1).map((e, i) => (
                  <span key={e.id}>
                    {i > 0 && ", "}
                    <Link href={`/${lang}/esphome#${e.id}`}>{l(lang, e.title)}</Link>
                  </span>
                ))}
              </p>
            )}
          </div>
        )}
        {projects.length > 0 && (
          <p className="mt-3 text-sm">
            {t(lang, "module.projectsUsing")}:{" "}
            {projects.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ", "}
                <Link href={`/${lang}/projects/${p.id}`}>{l(lang, p.title)}</Link>
              </span>
            ))}
          </p>
        )}
      </Section>

      {/* 5. troubleshooting */}
      {m.troubleshooting.length > 0 && (
        <Section id="troubleshooting" title={t(lang, "module.troubleshooting")}>
          <dl className="space-y-2">
            {m.troubleshooting.map((x, i) => (
              <div key={i} className="card p-3">
                <dt className="font-semibold">🩺 {l(lang, x.s)}</dt>
                <dd className="mt-1 text-slate-700">→ {l(lang, x.f)}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {/* 6. alternatives */}
      {m.relations.length > 0 && (
        <Section id="alternatives" title={t(lang, "module.alternatives")}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {m.relations.map((r, i) => {
              const other = relName(r.id);
              return (
                <li key={i} className="card p-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase">{t(lang, `module.relation.${r.t}`)}</span>
                  <div>
                    {other ? (
                      <Link href={`/${lang}/modules/${other.id}`}>
                        <span className="font-mono text-xs">{other.id}</span> {other.names[lang]}
                      </Link>
                    ) : (
                      <span className="font-semibold">{r.chip}</span>
                    )}
                  </div>
                  {r.n && <p className="text-sm text-slate-600">{l(lang, r.n)}</p>}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {/* 7. sources, corrections, publication page */}
      <Section id="sources" title={t(lang, "module.sources")}>
        {m.page && (
          <p className="mb-2">
            📘 {t(lang, "origin.publicationLong", { p: m.page })} –{" "}
            <Link href={`/${lang}/guide/${m.page}`}>{t(lang, "guide.page", { p: m.page })}</Link>
            {LOCAL_PDF && (
              <>
                {" · "}
                <a href={`/local-pdf/${lang}#page=${m.page}`} target="_blank" rel="noopener" data-testid="local-pdf">
                  {t(lang, "module.openPdfPage", { p: m.page })}
                </a>
              </>
            )}
          </p>
        )}
        {m.origin === "research" && <Callout kind="info">{t(lang, "origin.researchLong")}</Callout>}
        <ul className="space-y-1 text-sm">
          {m.sources.map((s) => (
            <li key={s.u} className="flex flex-wrap items-center gap-2">
              <a href={s.u} target="_blank" rel="noopener noreferrer">
                {s.t}
              </a>
              <StatusBadge lang={lang} st={s.st} />
              {s.d && <span className="text-xs text-slate-500">{s.d}</span>}
            </li>
          ))}
        </ul>
        {(m.fixes.length > 0 || corrections.length > 0) && (
          <>
            <h3 className="mt-4 mb-2 font-semibold">{t(lang, "module.fixes")}</h3>
            <ul className="space-y-2">
              {m.fixes.map((f, i) => (
                <li key={i} className="card p-3 text-sm">
                  <div className="font-semibold">{f.field}</div>
                  <div className="text-slate-500 line-through">
                    {t(lang, "module.original")}: {f.orig}
                  </div>
                  <div>
                    {t(lang, "module.now")}: {l(lang, f.now)}
                  </div>
                  <div className="text-slate-600">{l(lang, f.why)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
        {m.openQuestions.length > 0 && (
          <>
            <h3 className="mt-4 mb-2 font-semibold">{t(lang, "module.openQuestions")}</h3>
            <ul className="list-disc pl-5 text-sm">
              {m.openQuestions.map((q, i) => (
                <li key={i}>{l(lang, q)}</li>
              ))}
            </ul>
          </>
        )}
        <ModuleNote id={m.id} label={t(lang, "module.note")} placeholder={t(lang, "module.notePlaceholder")} />
        <p className="mt-4 text-xs text-slate-500">
          {t(lang, "about.version")}: {catalog.meta.dataVersion} · {fmtNum(lang, m.sources.length)} src
        </p>
      </Section>
    </article>
  );
}
