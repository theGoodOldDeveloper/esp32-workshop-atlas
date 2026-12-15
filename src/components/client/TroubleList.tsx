"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { norm } from "@/lib/normalize";

export interface TroubleItem {
  key: string;
  group: "modules" | "projects";
  title: string;
  href: string;
  s: string;
  f: string;
}

export function TroubleList({ items, placeholder, labels }: { items: TroubleItem[]; placeholder: string; labels: { modules: string; projects: string; symptom: string; fix: string } }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const terms = norm(q).split(" ").filter(Boolean);
    if (!terms.length) return items;
    return items.filter((it) => {
      const hay = norm(`${it.title} ${it.s} ${it.f}`);
      return terms.every((t) => hay.includes(t));
    });
  }, [q, items]);
  return (
    <div>
      <label htmlFor="tfilter" className="sr-only">
        {placeholder}
      </label>
      <input id="tfilter" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="mb-4 w-full max-w-xl" />
      {(["modules", "projects"] as const).map((g) => {
        const list = filtered.filter((x) => x.group === g);
        if (!list.length) return null;
        return (
          <section key={g} className="mb-6">
            <h2 className="mb-2 text-xl font-semibold text-navy-900">
              {labels[g]} <span className="text-sm font-normal text-slate-500">({list.length})</span>
            </h2>
            <ul className="grid gap-2 md:grid-cols-2">
              {list.map((it) => (
                <li key={it.key} className="card p-3">
                  <Link href={it.href} className="text-xs font-semibold">
                    {it.title}
                  </Link>
                  <p className="mt-1 font-semibold">
                    <span className="sr-only">{labels.symptom}: </span>🩺 {it.s}
                  </p>
                  <p className="text-sm text-slate-700">
                    <span className="sr-only">{labels.fix}: </span>→ {it.f}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
