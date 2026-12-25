import { Foto, FotoForras } from "@/komponensek/Foto";
import { Hiv } from "@/komponensek/Hiv";
import { Kereso } from "@/komponensek/Kereso";
import { Parvalaszto } from "@/komponensek/Parvalaszto";
import { erzekelok, fotoAdat, fotok, keres1, kijelzok, panelek } from "@/lib/adat";
import { parvalasztoAdat } from "@/lib/parvalaszto-adat";

const AJTOK = [
  { u: "/panelek", n: "Panelek", s: `${panelek.length} ESP32 panel lábkiosztással`, e: keres1(panelek, "xiao-esp32s3") },
  { u: "/kijelzok", n: "Kijelzők", s: `${kijelzok.length} érintős, sima és e-papír kijelző`, e: keres1(kijelzok, "guition-jc3248w535") },
  { u: "/erzekelok", n: "Érzékelők", s: `${erzekelok.length} érzékelő és kiegészítő bekötéssel`, e: keres1(erzekelok, "bme280") },
];
const AJANLAS = [
  { mire: "Első panelnek", u: "/panelek/", e: keres1(panelek, "esp32-s3-devkitc-1"), nev: "ESP32-S3-DevKitC-1 (N16R8)" },
  { mire: "Kicsi és olcsó", u: "/panelek/", e: keres1(panelek, "esp32-c3-supermini"), nev: "ESP32-C3 SuperMini" },
  { mire: "Hőmérő", u: "/erzekelok/", e: keres1(erzekelok, "sht40"), nev: "SHT40" },
  { mire: "Jelenlét", u: "/erzekelok/", e: keres1(erzekelok, "ld2410"), nev: "LD2410C" },
];

export default function Kezdolap() {
  return (
    <>
      <section className="-mx-4 bg-gradient-to-b from-mely to-mely-vilagos px-4 pb-10 pt-8 text-white sm:rounded-b-3xl sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-arany-vilagos">ESP32 HowTo</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Megmutatjuk, melyik drót hova megy.</h1>
        <p className="mt-2 max-w-2xl text-[#dceff2]">Képes útmutató ESP32 panelekhez, kijelzőkhöz és érzékelőkhöz, Home Assistant mellé.</p>
        <div className="mt-6 max-w-3xl"><Kereso hely="kezdolap" /></div>
      </section>

      <section aria-label="Eszközök" className="mt-8 grid gap-3 sm:grid-cols-3">
        {AJTOK.map((a) => (
          <div key={a.u} className="doboz p-3 hover:border-petrol">
            <Hiv href={a.u} className="block">
              <Foto foto={fotoAdat(fotok(a.e)[0])!} forras={false} elso sizes="(min-width: 36rem) 400px, 92vw" />
              <span className="mt-3 block text-xl font-semibold text-petrol">{a.n}</span>
              <span className="block">{a.s}</span>
            </Hiv>
            <FotoSor e={a.e} />
          </div>
        ))}
      </section>

      <section aria-labelledby="mit-mihez" className="mt-12">
        <h2 id="mit-mihez" className="mb-3 text-xl font-semibold sm:text-2xl">Mit kötsz mihez?</h2>
        <Parvalaszto adat={parvalasztoAdat(true)} panel="esp32-c3-supermini" erzekelo="hc-sr04" />
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-xl font-semibold sm:text-2xl">Ha most vennél</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {AJANLAS.map((a) => (
            <li key={a.e.id} className="doboz grid grid-cols-[7.5rem_1fr] items-start gap-4 p-3 sm:grid-cols-[9.5rem_1fr]">
              <Foto foto={fotoAdat(fotok(a.e)[0])!} rovid sizes="152px" />
              <div>
                <p className="text-halk">{a.mire}</p>
                <Hiv href={a.u + a.e.id} className="text-lg font-semibold leading-tight text-petrol underline-offset-4 hover:underline">{a.nev}</Hiv>
                <p className="mt-1">{a.e.alcim}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const FotoSor = ({ e }: { e: Parameters<typeof fotok>[0] }) => <FotoForras foto={fotoAdat(fotok(e)[0])!} rovid />;
