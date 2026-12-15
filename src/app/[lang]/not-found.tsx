"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";

export default function NotFound() {
  const lang = usePathname()?.startsWith("/hu") ? "hu" : "en";
  return (
    <div className="py-10">
      <h1 className="text-2xl font-bold text-navy-900">{t(lang, "notfound.title")}</h1>
      <p className="mt-2">{t(lang, "notfound.text")}</p>
      <p className="mt-4 flex gap-2">
        <Link className="btn btn-primary" href={`/${lang}/modules`}>
          {t(lang, "nav.modules")}
        </Link>
        <Link className="btn" href={`/${lang}`}>
          {t(lang, "nav.home")}
        </Link>
      </p>
    </div>
  );
}
