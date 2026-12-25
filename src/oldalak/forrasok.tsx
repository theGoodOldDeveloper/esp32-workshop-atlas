import type { Metadata } from "next";
import { adat } from "@/lib/adat";
import { SZ } from "@/lib/szovegek";
import { nyelvCimek, type Nyelv } from "@/lib/ut";

export const forrasokMeta = (ny: Nyelv): Metadata => ({ title: SZ[ny].forrasokCim, description: SZ[ny].forrasLeiras, alternates: nyelvCimek(ny, "/forrasok") });

const LICENC: [RegExp, string][] = [
  [/^CC BY-NC-SA 4\.0/, "https://creativecommons.org/licenses/by-nc-sa/4.0/deed."], [/^CC BY-NC 4\.0/, "https://creativecommons.org/licenses/by-nc/4.0/deed."],
  [/^CC BY-SA 4\.0/, "https://creativecommons.org/licenses/by-sa/4.0/deed."], [/^CC BY 2\.0/, "https://creativecommons.org/licenses/by/2.0/deed."], [/^GPL-3\.0/, "https://www.gnu.org/licenses/gpl-3.0.html"],
];
const hoszt = (u: string) => new URL(u).hostname.replace(/^www\./, "");

export function ForrasokLap({ ny }: { ny: Nyelv }) {
  const sz = SZ[ny], { panelek, kijelzok, erzekelok, regiPanelek, kepek } = adat(ny);
  const csoportok = [...Map.groupBy(Object.entries(kepek), ([, k]) => `${k.jogtulajdonos}|${k.licenc}`).values()].sort((a, b) => b.length - a.length);
  const eszkozok = [[sz.panelek, panelek], [sz.kijelzok, kijelzok], [sz.erzekelok, erzekelok], [sz.regi, regiPanelek]] as const;
  return (
    <>
      <h1 className="pt-8 text-3xl font-bold sm:text-4xl">{sz.forrasokCim}</h1>
      <section className="mt-8">
        <h2 className="text-xl font-semibold sm:text-2xl">{sz.kepek}</h2>
        <p className="mt-2 max-w-prose">{sz.kepekBev}</p>
        {csoportok.map((lista) => {
          const { jogtulajdonos, licenc } = lista[0]![1], url = LICENC.find(([m]) => m.test(licenc))?.[1].replace(/deed\.$/, `deed.${ny}`);
          return (
            <div key={jogtulajdonos + licenc} className="mt-7 border-t border-vonal pt-4">
              <h3 className="text-xl font-semibold">{jogtulajdonos.replace(/^(a gyártó|the manufacturer)/, (x) => x[0]!.toUpperCase() + x.slice(1))}</h3>
              <p className="mb-2 text-halk">{url ? <a className="link" href={url} rel="noopener license">{licenc}</a> : licenc}</p>
              <ul className="gap-x-8 sm:columns-2 lg:columns-3">{lista.map(([f, k]) => <li key={f} className="break-inside-avoid py-1 leading-snug"><a className="link" href={k.forras_url} rel="noopener">{k.felirat}</a></li>)}</ul>
            </div>
          );
        })}
      </section>
      <section className="mt-14">
        <h2 className="mb-4 text-xl font-semibold sm:text-2xl">{sz.adatok}</h2>
        {eszkozok.map(([cim, lista]) => (
          <details key={cim} className="nyit"><summary>{cim}</summary>
            <ul className="pb-4">{lista.map((e) => (
              <li key={e.id} className="grid gap-x-6 border-t border-vonal py-2 sm:grid-cols-[18rem_1fr]"><span className="font-semibold">{e.nev}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1">{e.forrasok.map((f) => <a key={f} className="link" href={f} rel="noopener">{hoszt(f)}</a>)}</span></li>
            ))}</ul>
          </details>
        ))}
      </section>
    </>
  );
}
