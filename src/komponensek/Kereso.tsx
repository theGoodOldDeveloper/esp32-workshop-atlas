"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { keres, type Talalat } from "@/lib/ekezet";
import { Hiv } from "./Hiv";

let index: Promise<Talalat[]> | null = null;
const betolt = () => (index ??= fetch("/kereso.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { index = null; throw e; }));

export function Kereso({ hely }: { hely: "fejlec" | "kezdolap" }) {
  const ut = usePathname(), router = useRouter(), id = useId();
  const [kerdes, setKerdes] = useState("");
  const [talalatok, setTalalatok] = useState<Talalat[] | null>(null);
  const [aktiv, setAktiv] = useState(-1);
  const [nyitva, setNyitva] = useState(false);
  const doboz = useRef<HTMLDivElement>(null);

  useEffect(() => { setKerdes(""); setNyitva(false); }, [ut]);
  useEffect(() => {
    let el = true;
    if (kerdes.trim().length < 2) { setTalalatok(null); return; }
    betolt().then((i) => { if (el) { setTalalatok(keres(i, kerdes)); setAktiv(-1); } }).catch(() => el && setTalalatok(null));
    return () => { el = false; };
  }, [kerdes]);

  if (hely === "fejlec" && ut === "/") return null; // a kezdőlapon a nagy kereső van
  const lathato = nyitva && talalatok !== null;

  return (
    <div ref={doboz} className="csak-kepernyo relative" role="search" onBlur={(e) => { if (!doboz.current?.contains(e.relatedTarget)) setNyitva(false); }}>
      <label htmlFor={id} className={hely === "fejlec" ? "sr-only" : "mb-1.5 block font-semibold"}>Mit keresel?</label>
      <input
        id={id} type="search" role="combobox" autoComplete="off" aria-expanded={lathato} aria-controls={`${id}-lista`} aria-autocomplete="list"
        aria-activedescendant={lathato && aktiv >= 0 ? `${id}-${aktiv}` : undefined}
        placeholder={hely === "fejlec" ? "Keresés" : "mozgás, páratartalom, sárga kijelző"}
        className={`w-full rounded-lg border border-halk bg-lap px-3 text-tinta placeholder:text-halk ${hely === "fejlec" ? "h-10" : "h-13 text-lg"}`}
        value={kerdes}
        onFocus={() => { setNyitva(true); betolt().catch(() => {}); }}
        onChange={(e) => { setKerdes(e.target.value); setNyitva(true); }}
        onKeyDown={(e) => {
          if (e.key === "Escape") { setNyitva(false); return; }
          if (!talalatok?.length) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setNyitva(true); setAktiv((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + talalatok.length + (a < 0 && e.key === "ArrowUp" ? 1 : 0)) % talalatok.length); }
          if (e.key === "Enter") { e.preventDefault(); router.push(talalatok[Math.max(aktiv, 0)]!.u); }
        }}
      />
      <div id={`${id}-lista`} role="listbox" aria-label="Találatok" hidden={!lathato} className={`absolute top-full z-30 mt-1 overflow-hidden rounded-lg border border-vonal bg-lap shadow-lg ${hely === "fejlec" ? "right-0 w-[min(22rem,calc(100vw-2rem))]" : "w-full"}`}>
        {talalatok?.map((t, i) => (
          <Hiv key={t.u} href={t.u} id={`${id}-${i}`} role="option" aria-selected={i === aktiv} tabIndex={-1} className={`block border-t border-vonal px-3 py-2 first:border-t-0 hover:bg-szonyeg ${i === aktiv ? "bg-szonyeg" : ""}`}>
            <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{t.n}</span><span className="shrink-0 text-sm text-halk">{t.t}</span></span>
            <span className="block text-[0.95rem] text-halk">{t.a}</span>
          </Hiv>
        ))}
        {talalatok?.length === 0 && <p className="px-3 py-3">Erre nincs találat. Próbáld rövidebben, vagy a modul típusszámával.</p>}
      </div>
    </div>
  );
}
