"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Sima <details>, ezért JavaScript nélkül is nyílik. Oldalváltáskor becsukódik. */
export function MobilMenu({ children }: { children: React.ReactNode }) {
  const ut = usePathname(), d = useRef<HTMLDetailsElement>(null);
  useEffect(() => { d.current?.removeAttribute("open"); }, [ut]);
  return (
    <details ref={d} className="mobilmenu relative lg:hidden">
      <summary className="gomb-kicsi gomb-uveg"><span aria-hidden>☰</span><span className="sr-only sm:not-sr-only">Menü</span></summary>
      <nav aria-label="Menü" className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-vonal bg-lap p-2 text-tinta shadow-xl">{children}</nav>
    </details>
  );
}
