"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/types";

export function SearchBox({ lang, placeholder, label, button, big = false }: { lang: Lang; placeholder: string; label: string; button: string; big?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const onModules = pathname?.endsWith("/modules");
  const [q, setQ] = useState(onModules ? params?.get("q") ?? "" : "");
  useEffect(() => {
    if (onModules) setQ(params?.get("q") ?? "");
  }, [params, onModules]);
  return (
    <form
      role="search"
      action={`/${lang}/modules`}
      className="flex w-full gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const next = new URLSearchParams(onModules ? params?.toString() : "");
        if (q.trim()) next.set("q", q.trim());
        else next.delete("q");
        next.delete("ign");
        router.push(`/${lang}/modules${next.size ? `?${next}` : ""}`);
      }}
    >
      <label className="sr-only" htmlFor={big ? "search-big" : "search"}>
        {label}
      </label>
      <input
        id={big ? "search-big" : "search"}
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className={`min-w-0 flex-1 ${big ? "!py-3 text-lg" : "!py-1.5"}`}
        data-testid={big ? "search-big" : "search"}
      />
      <button type="submit" className={`btn ${big ? "btn-gold !min-h-12 px-5" : "btn-gold"}`}>
        <span aria-hidden>🔍</span>
        <span className={big ? "" : "sr-only sm:not-sr-only"}>{button}</span>
      </button>
    </form>
  );
}
