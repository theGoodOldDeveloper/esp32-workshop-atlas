// A fejléc és a lábléc megjelenése a korábbi oldalé, a menü az újé.
import { SZ } from "@/lib/szovegek";
import type { Nyelv } from "@/lib/ut";
import { Hiv } from "./Hiv";
import { Kereso } from "./Kereso";
import { MobilMenu } from "./MobilMenu";
import { NyelvValto } from "./NyelvValto";
import { TemaValto } from "./TemaValto";

const menu = (ny: Nyelv) => [["/panelek", SZ[ny].panelek], ["/kijelzok", SZ[ny].kijelzok], ["/erzekelok", SZ[ny].erzekelok]] as const;
const forras = (ny: Nyelv) => ["/forrasok", SZ[ny].forrasokCim] as const;

export function Fejlec({ ny }: { ny: Nyelv }) {
  const MENU = menu(ny), FORRAS = forras(ny);
  return (
    <header className="csak-kepernyo sticky top-0 z-30 bg-mely text-white shadow">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3">
        <Hiv ny={ny} href="/" className="flex shrink-0 items-center gap-2">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-md bg-marka text-sm font-bold">32</span>
          <span className="sr-only leading-tight font-semibold sm:not-sr-only">ESP32 <span className="text-arany-vilagos">•</span> HA<span className="block text-xs font-normal text-white/70">ESP32 HowTo</span></span>
        </Hiv>
        <div className="hidden min-w-0 flex-1 md:block"><Kereso ny={ny} hely="fejlec" /></div>
        <div className="ml-auto flex items-center gap-2">
          <NyelvValto />
          <TemaValto ny={ny} />
          <MobilMenu cim={SZ[ny].menu}>
            <div className="p-2 md:hidden"><Kereso ny={ny} hely="fejlec" /></div>
            <ul>{[...MENU, FORRAS].map(([u, n]) => <li key={u}><Hiv ny={ny} href={u} className="block rounded-lg px-3 py-2.5 hover:bg-szonyeg">{n}</Hiv></li>)}</ul>
          </MobilMenu>
        </div>
      </div>
      <nav className="hidden border-t border-white/10 bg-melyebb/40 lg:block" aria-label={SZ[ny].fomenu}>
        <ul className="mx-auto flex max-w-7xl gap-1 px-3 py-1 text-sm">
          {MENU.map(([u, n]) => <li key={u}><Hiv ny={ny} href={u} className="block rounded-md px-3 py-1.5 text-white/90 hover:bg-white/10 hover:text-white">{n}</Hiv></li>)}
          <li className="ml-auto"><Hiv ny={ny} href={FORRAS[0]} className="block rounded-md px-2.5 py-1.5 text-white/70 hover:bg-white/10 hover:text-white">{FORRAS[1]}</Hiv></li>
        </ul>
      </nav>
    </header>
  );
}

export function Lablec({ ny }: { ny: Nyelv }) {
  const MENU = menu(ny), FORRAS = forras(ny);
  return (
    <footer className="csak-kepernyo border-t border-vonal bg-lap">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm text-halk sm:grid-cols-2">
        <div>
          <p className="font-semibold text-tinta">ESP32 HowTo</p>
          <p className="mt-1">{SZ[ny].lablec}</p>
        </div>
        <ul className="space-y-1">{[...MENU, FORRAS].map(([u, n]) => <li key={u}><Hiv ny={ny} href={u} className="text-petrol underline-offset-2 hover:underline">{n}</Hiv></li>)}</ul>
      </div>
    </footer>
  );
}
