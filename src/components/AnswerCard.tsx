/** One curated answer: why, compatible devices, accessories, wiring, limits, check and the validated ESPHome YAML. */
import Link from "next/link";
import type { Answer, Lang } from "@/lib/types";
import { pickHref } from "@/lib/answers";
import { CopyButton } from "./client/CopyButton";

export function AnswerCard({ lang, a, names, open = true }: { lang: Lang; a: Answer; names: Record<string, string>; open?: boolean }) {
  const H = lang === "hu";
  return (
    <article className="card p-4" id={a.id.toLowerCase()} data-testid="answer" data-id={a.id}>
      <h2 className="text-lg font-semibold text-navy-900">
        <span className="badge badge-info mr-2 font-mono">{a.id}</span>
        {a.q[lang]}
      </h2>
      <p className="mt-2 text-slate-800">{a.why[lang]}</p>
      <h3 className="mt-3 font-semibold text-navy-900">{H ? "Kompatibilis eszközök" : "Compatible devices"}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {a.picks.map((p) => (
          <li key={p.type + p.id}>
            <Link href={pickHref(lang, p)} className="font-medium">
              {names[`${p.type}:${p.id}`] ?? p.id}
            </Link>{" "}
            <span className="text-slate-600">– {p.role[lang]}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <h3 className="font-semibold text-navy-900">{H ? "Kiegészítők" : "Accessories"}</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {a.accessories[lang].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold text-navy-900">{H ? "Bekötés" : "Wiring"}</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {a.wiring[lang].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-3 rounded-lg border-l-4 border-warn-700/50 bg-warn-50 p-2 text-sm">⚠ {a.limits[lang]}</p>
      <p className="mt-2 text-sm">
        <strong>✓ {H ? "Ellenőrzés:" : "Check:"}</strong> {a.check[lang]}
      </p>
      <details className="mt-3" open={open}>
        <summary className="cursor-pointer font-semibold text-navy-900">
          ESPHome YAML{" "}
          {a.validation?.ok ? (
            <span className="badge badge-ok">
              ✓ esphome config {a.validation.esphome}
            </span>
          ) : (
            <span className="badge badge-warn">{H ? "nincs validálva" : "not validated"}</span>
          )}
        </summary>
        <div className="relative mt-2">
          <div className="absolute top-2 right-2">
            <CopyButton text={a.yamlText} label={H ? "Másolás" : "Copy"} done={H ? "Másolva" : "Copied"} />
          </div>
          <pre className="code max-h-96 overflow-auto">
            <code>{a.yamlText}</code>
          </pre>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          {H
            ? "Sémaellenőrzés (esphome config): nincs lefordítva és hardveren tesztelve. A titkokat a secrets.yaml-be tedd."
            : "Schema check (esphome config): not compiled and not tested on hardware. Put the secrets into secrets.yaml."}
        </p>
      </details>
      {a.task && (
        <p className="mt-2 text-sm">
          <Link href={`/${lang}/tasks/${a.task}`}>{H ? "A feladat oldala →" : "Task page →"}</Link>
        </p>
      )}
    </article>
  );
}
