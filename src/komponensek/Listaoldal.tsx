import { fotoAdat, fotok, nevReszek } from "@/lib/adat";
import type { Erzekelo, Kijelzo, Panel } from "@/lib/sema";
import { Foto } from "./Foto";
import { SZ } from "@/lib/szovegek";
import { ut, type Nyelv } from "@/lib/ut";
import { ModulKep } from "./ModulKep";

/** Szűrhető lista. A szűrés tiszta CSS (rádiógomb + :has), így JavaScript nélkül is működik. */
export function Szurheto({ ny, cim, bevezeto, szurok, children }: { ny: Nyelv; cim: string; bevezeto: string; szurok: { id: string; nev: string }[]; children: React.ReactNode }) {
  const css = szurok.map((s) => `.szurheto:has(#sz-${s.id}:checked) [data-sz]:not([data-sz~="${s.id}"])`).join(",") + "{display:none}";
  return (
    <div className="szurheto">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <h1 className="pt-8 text-3xl font-bold sm:text-4xl">{cim}</h1>
      <p className="mt-2 max-w-prose text-lg leading-snug text-halk">{bevezeto}</p>
      <fieldset className="szurosor csak-kepernyo">
        <legend className="sr-only">{SZ[ny].mitMutasson}</legend>
        {[{ id: "mind", nev: SZ[ny].mind }, ...szurok].map((s) => (
          <span key={s.id}><input type="radio" name="szuro" id={`sz-${s.id}`} defaultChecked={s.id === "mind"} /><label htmlFor={`sz-${s.id}`}>{s.nev}</label></span>
        ))}
      </fieldset>
      {children}
    </div>
  );
}

export const Kartyak = ({ children }: { children: React.ReactNode }) => <ul className="kartyak">{children}</ul>;

/** A név hivatkozása az egész tételt lefedi. Sima <a>: visszalépéskor a böngésző így megőrzi a szűrőt és a görgetést. */
export function Kartya({ ny, e, u, sz, kezdd, szint: H = "h3", elso }: { ny: Nyelv; e: Panel | Kijelzo | Erzekelo; u: string; sz?: string[]; kezdd?: boolean; szint?: "h2" | "h3"; elso?: boolean }) {
  const foto = fotoAdat(fotok(e)[0]), [nev, mellek] = nevReszek(e.nev);
  return (
    <li className="kartya" data-sz={sz?.join(" ")}>
      {foto ? <Foto ny={ny} foto={foto} rovid elso={elso} sizes="(min-width: 64rem) 264px, (min-width: 36rem) 45vw, 120px" /> : <ModulKep ny={ny} e={e} />}
      <div className="min-w-0">
        {kezdd && <p className="kezdd">{SZ[ny].ezzelKezdd}</p>}
        <H className="text-lg font-semibold leading-tight"><a href={ut(ny, u)} className="kartya-link">{nev}{mellek && <span className="block text-base font-medium leading-snug text-halk"> {mellek}</span>}</a></H>
        <p className="mt-1 leading-snug">{e.alcim}</p>
        {e.meret && <p className="mt-1 text-[0.95rem] leading-snug text-halk">{e.meret}</p>}
      </div>
    </li>
  );
}
