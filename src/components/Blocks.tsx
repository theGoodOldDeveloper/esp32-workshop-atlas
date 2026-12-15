import Link from "next/link";
import type { Block, Lang, Page } from "@/lib/types";
import { t } from "@/lib/i18n";
import { guide, moduleById } from "@/lib/data";
import { ZoomImage } from "./client/ZoomImage";
import { CopyButton } from "./client/CopyButton";

const MODULE_HEADING = /^(M\d{3}) · (.+)$/;

function BlockView({ b, lang }: { b: Block; lang: Lang }) {
  switch (b.type) {
    case "para":
      return <p className="my-2 leading-relaxed">{String(b.text)}</p>;
    case "label":
      return (
        <p className="my-1.5">
          <span className="font-semibold text-navy-900">{String(b.label)}: </span>
          {String(b.text)}
        </p>
      );
    case "link":
      return (
        <p className="my-1">
          <a href={String(b.url)} target="_blank" rel="noopener noreferrer">
            ↗ {String(b.text)}
          </a>
        </p>
      );
    case "code": {
      const text = String(b.text);
      return (
        <div className="my-3">
          <div className="mb-1 flex justify-end">
            <CopyButton text={text} label={t(lang, "common.copy")} done={t(lang, "common.copied")} />
          </div>
          <pre className="code">{text}</pre>
        </div>
      );
    }
    case "table": {
      const head = b.head as string[];
      const rows = b.rows as string[][];
      return (
        <div className="card my-3 overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                {head.map((h, i) => (
                  <th key={i} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="font-semibold">{c}</th> : <td key={j}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "figure": {
      const f = guide.figures.find((x) => x.img === b.img);
      if (!f) return null;
      return (
        <div className="max-w-2xl">
          <ZoomImage src={`/figures/${lang}/${f.file}`} alt={f.alt[lang]} width={f.w[lang]} height={f.h[lang]} caption={f.caption[lang]} zoomLabel={t(lang, "guide.zoom")} closeLabel={t(lang, "common.close")} />
          {f.module && (
            <p className="-mt-2 mb-2 text-sm">
              <Link href={`/${lang}/modules/${f.module}`}>→ {t(lang, "guide.moduleCard")}</Link>
            </p>
          )}
        </div>
      );
    }
    case "pinrow": {
      const pins = b.pins as string[];
      return (
        <div className="my-2 overflow-x-auto">
          <div className="text-xs font-semibold text-slate-600">
            {String(b.header)} · {String(b.count)}
          </div>
          <ol className="flex gap-1 font-mono text-xs">
            {pins.map((p, i) => (
              <li key={i} className="rounded border border-slate-300 bg-white px-1.5 py-0.5 whitespace-nowrap">
                {p}
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case "busline":
      return (
        <p className="my-1 text-sm">
          <span className="badge badge-info">{String(b.bus)}</span> <span className="text-slate-600">{String(b.board)}</span>
        </p>
      );
    case "index":
      return (
        <li>
          <Link href={`/${lang}/guide/${b.page}`}>{String(b.term)}</Link> <span className="text-slate-500">{String(b.page)}</span>
        </li>
      );
    default:
      return null;
  }
}

export function PageBlocks({ page, lang }: { page: Page; lang: Lang }) {
  return (
    <div className="prose-atlas">
      {page.sections.map((s, i) => {
        const mod = s.heading?.match(MODULE_HEADING);
        const indexBlocks = s.blocks.filter((b) => b.type === "index");
        return (
          <section key={i} className={mod ? "card my-4 p-4" : ""}>
            {s.heading && (
              <h2>
                {mod ? (
                  <>
                    <span className="mr-2 font-mono text-sm text-slate-500">{mod[1]}</span>
                    {mod[2]}
                  </>
                ) : (
                  s.heading
                )}
              </h2>
            )}
            {s.blocks.filter((b) => b.type !== "index").map((b, j) => (
              <BlockView key={j} b={b} lang={lang} />
            ))}
            {indexBlocks.length > 0 && (
              <ul className="columns-1 gap-6 text-sm sm:columns-2 lg:columns-3">
                {indexBlocks.map((b, j) => (
                  <BlockView key={j} b={b} lang={lang} />
                ))}
              </ul>
            )}
            {mod && moduleById(mod[1]) && (
              <p className="mt-2">
                <Link className="btn" href={`/${lang}/modules/${mod[1]}`}>
                  → {t(lang, "guide.moduleCard")}
                </Link>
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
