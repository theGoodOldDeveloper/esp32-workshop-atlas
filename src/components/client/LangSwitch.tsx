"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/types";

/**
 * Switches language and keeps everything else: path, query (filters, sort, compare, board, pin…) and hash (tab).
 * Saves the manual choice (cookie for the server, localStorage + service worker for offline "/").
 */
export function rememberLang(lang: Lang) {
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem("atlas.lang", lang);
  } catch {
    /* ignore */
  }
  navigator.serviceWorker?.controller?.postMessage({ type: "lang", lang });
}

export function LangSwitch({ lang, label, title }: { lang: Lang; label: string; title: string }) {
  const pathname = usePathname() ?? `/${lang}`;
  const other: Lang = lang === "en" ? "hu" : "en";
  const base = pathname.replace(/^\/(en|hu)(?=\/|$)/, `/${other}`);
  const [href, setHref] = useState(base);
  useEffect(() => {
    const update = () => setHref(base + window.location.search + window.location.hash);
    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("atlas:urlchange", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("atlas:urlchange", update);
    };
  }, [base]);
  return (
    <a
      href={href}
      hrefLang={other}
      lang={other}
      aria-label={title}
      title={title}
      className="btn !min-h-9 border-white/30 bg-white/10 !px-2.5 text-white hover:bg-white/20 hover:text-white"
      data-testid="lang-switch"
      onClick={(e) => {
        rememberLang(other);
        // read the live URL at click time (filters may have changed without a re-render)
        e.currentTarget.href = base + window.location.search + window.location.hash;
      }}
    >
      <span aria-hidden>🌐</span> {label}
    </a>
  );
}
