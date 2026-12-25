import { Foto, FotoForras } from "@/komponensek/Foto";
import { Hiv } from "@/komponensek/Hiv";
import { Kereso } from "@/komponensek/Kereso";
import { Parvalaszto } from "@/komponensek/Parvalaszto";
import { adat, fotoAdat, fotok, keres1 } from "@/lib/adat";
import { parvalasztoAdat } from "@/lib/parvalaszto-adat";
import { SZ } from "@/lib/szovegek";
import { nyelvCimek, type Nyelv } from "@/lib/ut";

export const kezdolapMeta = (ny: Nyelv) => ({ alternates: nyelvCimek(ny, "/") });

export function Kezdolap({ ny }: { ny: Nyelv }) {
  const sz = SZ[ny], { panelek, kijelzok, erzekelok } = adat(ny);
  const AJTOK = [
    { u: "/panelek", n: sz.panelek, s: sz.ajtoPanel(panelek.length), e: keres1(panelek, "xiao-esp32s3") },
    { u: "/kijelzok", n: sz.kijelzok, s: sz.ajtoKijelzo(kijelzok.length), e: keres1(kijelzok, "guition-jc3248w535") },
    { u: "/erzekelok", n: sz.erzekelok, s: sz.ajtoErzekelo(erzekelok.length), e: keres1(erzekelok, "bme280") },
  ];
  const AJANLAS = [
    { mire: sz.elsoPanel, u: "/panelek/", e: keres1(panelek, "esp32-s3-devkitc-1"), nev: "ESP32-S3-DevKitC-1 (N16R8)" },
    { mire: sz.kicsiOlcso, u: "/panelek/", e: keres1(panelek, "esp32-c3-supermini"), nev: "ESP32-C3 SuperMini" },
    { mire: sz.homero, u: "/erzekelok/", e: keres1(erzekelok, "sht40"), nev: "SHT40" },
    { mire: sz.jelenlet, u: "/erzekelok/", e: keres1(erzekelok, "ld2410"), nev: "LD2410C" },
  ];
  return (
    <>
      <section className="-mx-4 bg-gradient-to-b from-mely to-mely-vilagos px-4 pb-10 pt-8 text-white sm:rounded-b-3xl sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-arany-vilagos">ESP32 HowTo</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{sz.kezdoCim}</h1>
        <p className="mt-2 max-w-2xl text-[#dceff2]">{sz.leiras}</p>
        <div className="mt-6 max-w-3xl"><Kereso ny={ny} hely="kezdolap" /></div>
      </section>

      <section aria-label={sz.eszkozok} className="mt-8 grid gap-3 sm:grid-cols-3">
        {AJTOK.map((a) => (
          <div key={a.u} className="doboz p-3 hover:border-petrol">
            <Hiv ny={ny} href={a.u} className="block">
              <Foto ny={ny} foto={fotoAdat(fotok(a.e)[0])!} forras={false} elso sizes="(min-width: 36rem) 400px, 92vw" />
              <span className="mt-3 block text-xl font-semibold text-petrol">{a.n}</span>
              <span className="block">{a.s}</span>
            </Hiv>
            <FotoForras ny={ny} foto={fotoAdat(fotok(a.e)[0])!} rovid />
          </div>
        ))}
      </section>

      <section aria-labelledby="mit-mihez" className="mt-12">
        <h2 id="mit-mihez" className="mb-3 text-xl font-semibold sm:text-2xl">{sz.mitMihez}</h2>
        <Parvalaszto ny={ny} adat={parvalasztoAdat(ny, true)} panel="esp32-c3-supermini" erzekelo="hc-sr04" />
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-xl font-semibold sm:text-2xl">{sz.haMostVennel}</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {AJANLAS.map((a) => (
            <li key={a.e.id} className="doboz grid grid-cols-[7.5rem_1fr] items-start gap-4 p-3 sm:grid-cols-[9.5rem_1fr]">
              <Foto ny={ny} foto={fotoAdat(fotok(a.e)[0])!} rovid sizes="152px" />
              <div>
                <p className="text-halk">{a.mire}</p>
                <Hiv ny={ny} href={a.u + a.e.id} className="text-lg font-semibold leading-tight text-petrol underline-offset-4 hover:underline">{a.nev}</Hiv>
                <p className="mt-1">{a.e.alcim}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
