import { SZ } from "@/lib/szovegek";
import type { Nyelv } from "@/lib/ut";
import type { Erzekelo, Kijelzo, Panel } from "@/lib/sema";

/** Ahol nincs felhasználható fotó: a modul egyszerű rajza a saját lábaival. */
export function ModulKep({ ny, e, className = "" }: { ny: Nyelv; e: Panel | Kijelzo | Erzekelo; className?: string }) {
  const labak = Array.isArray(e.labak) ? e.labak.map((l) => l.nev) : [];
  const W = 400, lepes = 300 / Math.max(labak.length, 1);
  return (
    <figure className={className}>
      <div className="keret szonyeg">
        <svg viewBox={`0 0 ${W} 300`} className="absolute inset-0 h-full w-full" role="img" aria-label={SZ[ny].rajza(e.nev)}>
          <rect x="40" y="55" width="320" height="190" rx="14" fill="var(--modul)" />
          <text x="200" y="135" textAnchor="middle" fill="#fff" fontSize="32" fontWeight="600" style={{ fontFamily: "var(--font-rajz)" }}>{e.nev}</text>
          {labak.map((l, i) => <g key={l}><circle cx={50 + lepes * (i + 0.5)} cy="222" r="9" fill="var(--arany)" /><text x={50 + lepes * (i + 0.5)} y="200" textAnchor="middle" fill="#fff" fontSize="19" fontWeight="600" style={{ fontFamily: "var(--font-rajz)" }}>{l}</text></g>)}
        </svg>
      </div>
      <figcaption className="forras">{SZ[ny].sajatRajz}</figcaption>
    </figure>
  );
}
