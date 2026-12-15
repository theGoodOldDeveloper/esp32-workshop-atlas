import type { Metadata } from "next";
import type { Lang } from "./types";
import { t } from "./i18n";
import { SITE_URL } from "./data";

/** Per-page metadata with hreflang alternates. `path` is without the language prefix ("" for home). */
export function pageMeta(lang: Lang, path: string, title?: string, description?: string): Metadata {
  const site = t(lang, "site.name");
  const desc = description ?? t(lang, "site.description");
  return {
    metadataBase: new URL(SITE_URL),
    title: title ? `${title} · ${t(lang, "site.short")}` : site,
    description: desc.length > 300 ? `${desc.slice(0, 297)}…` : desc,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { en: `/en${path}`, hu: `/hu${path}`, "x-default": `/en${path}` },
    },
    openGraph: { title: title ?? site, description: desc, locale: lang === "hu" ? "hu_HU" : "en_GB", type: "website", siteName: site },
  };
}

export type LangParams = { params: Promise<{ lang: string }> };
