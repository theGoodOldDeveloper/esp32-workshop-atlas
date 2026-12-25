"use client";
import { useState } from "react";
import { SZ } from "@/lib/szovegek";
import type { Nyelv } from "@/lib/ut";
import type { FotoAdat, Rajz } from "@/lib/tipusok";
import { Drotrajz, Figyelmeztetesek } from "./Drotrajz";
import { Hiv } from "./Hiv";

export type PanelRajz = { id: string; nev: string; foto: FotoAdat | null; rajz: Rajz };

/** Az érzékelő oldalán: ugyanaz a bekötési rajz, választható panellel. */
export function BekotesValaszto({ ny, erzekelo, modulNev, modulFoto, csoportok, kezdo }: { ny: Nyelv; erzekelo: string; modulNev: string; modulFoto: FotoAdat | null; csoportok: { cim: string; lista: PanelRajz[] }[]; kezdo: string }) {
  const [id, setId] = useState(kezdo);
  const p = csoportok.flatMap((c) => c.lista).find((x) => x.id === id)!;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block w-full sm:w-96"><span className="mb-1 block font-semibold">{SZ[ny].melyikPanel}</span>
          <select className="valaszto" value={id} onChange={(e) => setId(e.target.value)}>
            {csoportok.map((c) => <optgroup key={c.cim} label={c.cim}>{c.lista.map((x) => <option key={x.id} value={x.id}>{x.nev}</option>)}</optgroup>)}
          </select>
        </label>
        <Hiv ny={ny} href={`/bekotes/${id}/${erzekelo}`} className="gomb w-full sm:w-auto">{SZ[ny].kodEhhez}</Hiv>
      </div>
      <Drotrajz ny={ny} rajz={p.rajz} modulNev={modulNev} panelNev={p.nev} modulFoto={modulFoto} panelFoto={p.foto} />
      <Figyelmeztetesek ny={ny} lista={p.rajz.figyelmeztetes} kell={p.rajz.kell} />
    </div>
  );
}
