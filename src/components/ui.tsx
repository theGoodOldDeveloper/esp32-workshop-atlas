import type { ReactNode } from "react";
import type { Lang, ValueStatus, Module, ParamValue, L10n } from "@/lib/types";
import { t, fmtNum, fmtVal } from "@/lib/i18n";

/** Status badges carry a text label and an icon, so they read without colour. */
const STATUS_STYLE: Record<ValueStatus, [string, string]> = {
  ver: ["badge-ok", "✓"],
  pub: ["badge-info", "📘"],
  ds: ["badge-warn", "≈"],
  community: ["badge-muted", "◌"],
  unknown: ["badge-muted", "?"],
  na: ["badge-muted", "–"],
  unsupported: ["badge-err", "✕"],
};
export function StatusBadge({ lang, st, title }: { lang: Lang; st: ValueStatus | "publication"; title?: string }) {
  const s: ValueStatus = st === "publication" ? "pub" : st;
  const [cls, icon] = STATUS_STYLE[s];
  return (
    <span className={`badge ${cls}`} title={title}>
      <span aria-hidden>{icon}</span>
      {t(lang, `status.${s}` as const)}
    </span>
  );
}

const CERT_STYLE: Record<Module["certainty"], [string, string]> = {
  verified: ["badge-ok", "✓"],
  publication: ["badge-info", "📘"],
  "needs-check": ["badge-warn", "⚠"],
};
export function CertBadge({ lang, c }: { lang: Lang; c: Module["certainty"] }) {
  const [cls, icon] = CERT_STYLE[c];
  return (
    <span className={`badge ${cls}`}>
      <span aria-hidden>{icon}</span>
      {t(lang, `cert.${c}` as const)}
    </span>
  );
}

export function OriginBadge({ lang, origin, page }: { lang: Lang; origin: "publication" | "research"; page?: number | null }) {
  return origin === "publication" ? (
    <span className="badge badge-info" title={page ? t(lang, "origin.publicationLong", { p: page }) : undefined}>
      <span aria-hidden>📘</span>
      {t(lang, "origin.publication")}
      {page ? ` · ${page}.` : ""}
    </span>
  ) : (
    <span className="badge badge-research" title={t(lang, "origin.researchLong")}>
      <span aria-hidden>🔬</span>
      {t(lang, "origin.research")}
    </span>
  );
}

export function LogicBadge({ lang, logic }: { lang: Lang; logic: Module["logic"] }) {
  if (logic === "3.3") return <span className="badge badge-ok">⚡ {t(lang, "elec.logic.3.3")}</span>;
  if (logic === "5") return <span className="badge badge-err">⚠ 5 V</span>;
  return <span className="badge badge-muted">? {t(lang, "common.unknown")}</span>;
}

export function DiffBadge({ lang, d }: { lang: Lang; d: number }) {
  const n = Math.min(3, Math.max(1, d));
  return (
    <span className="badge badge-muted" title={t(lang, "projects.difficulty")}>
      <span aria-hidden>{"●".repeat(n) + "○".repeat(3 - n)}</span>
      {t(lang, `diff.${n}` as "diff.1")}
    </span>
  );
}

export function fmtParam(lang: Lang, v: ParamValue, unit?: string): string {
  if (v === null) return t(lang, "common.unknown");
  if (typeof v === "boolean") return t(lang, v ? "common.yes" : "common.no");
  if (typeof v === "string") return v;
  return fmtVal(lang, v, unit);
}

export function supplyText(lang: Lang, m: Pick<Module, "supply" | "supplyState">): string {
  if (m.supplyState === "na") return t(lang, "elec.supply.na");
  if (!m.supply) return t(lang, "elec.supply.unknown");
  return m.supply.min === m.supply.max ? `${fmtNum(lang, m.supply.min)} V` : `${fmtNum(lang, m.supply.min)}–${fmtNum(lang, m.supply.max)} V`;
}

export function Section({ id, title, children, className = "" }: { id?: string; title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-24 ${className}`} aria-labelledby={id ? `${id}-h` : undefined}>
      <h2 id={id ? `${id}-h` : undefined} className="mt-8 mb-3 text-xl font-semibold text-navy-900">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PageTitle({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">{title}</h1>
      {intro && <p className="mt-2 max-w-3xl text-slate-700">{intro}</p>}
      {children}
    </div>
  );
}

export function Callout({ kind, title, children }: { kind: "warn" | "info" | "err" | "ok"; title?: ReactNode; children: ReactNode }) {
  const style = {
    warn: "border-warn-700/40 bg-warn-50 text-warn-700",
    info: "border-teal-600/30 bg-teal-50 text-navy-900",
    err: "border-err-700/40 bg-err-50 text-err-700",
    ok: "border-ok-600/30 bg-ok-50 text-ok-600",
  }[kind];
  const icon = { warn: "⚠", info: "ℹ", err: "⛔", ok: "✓" }[kind];
  return (
    <div className={`my-3 rounded-lg border-l-4 p-3 ${style}`} role={kind === "err" || kind === "warn" ? "note" : undefined}>
      <div className="flex gap-2">
        <span aria-hidden className="font-bold">
          {icon}
        </span>
        <div className="min-w-0 text-slate-800">
          {title && <div className="font-semibold">{title}</div>}
          {children}
        </div>
      </div>
    </div>
  );
}

export const L = ({ lang, v }: { lang: Lang; v?: L10n | null }) => <>{v ? v[lang] || v.en : ""}</>;
