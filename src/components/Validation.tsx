import type { ExampleValidation, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export function ValidationBadge({ lang, v }: { lang: Lang; v: ExampleValidation | null }) {
  if (!v || !v.ok)
    return (
      <span className="badge badge-muted" data-status="snippet">
        ✎ {t(lang, "esphome.status.snippet")} · {t(lang, "esphome.notChecked")}
      </span>
    );
  return (
    <span className="badge badge-ok" data-status={v.status} title={t(lang, "esphome.statusText", { s: t(lang, `esphome.status.${v.status}`), v: v.esphome, d: v.date, m: v.method })}>
      ✓ {t(lang, `esphome.status.${v.status}`)} · ESPHome {v.esphome}
    </span>
  );
}

export function ValidationText({ lang, v }: { lang: Lang; v: ExampleValidation | null }) {
  if (!v || !v.ok) return <p className="text-xs text-slate-600">{t(lang, "esphome.notChecked")}</p>;
  return <p className="text-xs text-slate-600">{t(lang, "esphome.statusText", { s: t(lang, `esphome.status.${v.status}`), v: v.esphome, d: v.date, m: v.method })}</p>;
}
