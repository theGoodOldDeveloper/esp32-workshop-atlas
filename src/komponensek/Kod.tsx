"use client";
import { useState } from "react";
import { SZ } from "@/lib/szovegek";
import type { Nyelv } from "@/lib/ut";

export function Kod({ ny, darabok }: { ny: Nyelv; darabok: { szoveg: string; lab: boolean }[] }) {
  const [kesz, setKesz] = useState(false);
  const masol = async () => {
    await navigator.clipboard.writeText(darabok.map((d) => d.szoveg).join("") + "\n");
    setKesz(true);
    setTimeout(() => setKesz(false), 2000);
  };
  return (
    <div className="relative">
      <button type="button" onClick={masol} className="csak-kepernyo absolute right-2 top-2 rounded-md bg-[var(--gomb)] px-3 py-1.5 text-sm font-semibold text-white">{kesz ? SZ[ny].kimasolva : SZ[ny].masolas}</button>
      <pre className="kod" tabIndex={0} aria-label={SZ[ny].kodCim}><code>{darabok.map((d, i) => (d.lab ? <mark key={i}>{d.szoveg}</mark> : d.szoveg))}</code></pre>
    </div>
  );
}
