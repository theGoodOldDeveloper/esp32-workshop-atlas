import Link from "next/link";
import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { Callout, PageTitle, Section } from "@/components/ui";
import { Illustration } from "@/components/Hardware";
import { MountingTool } from "@/components/client/MountingTool";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/mounting", t(lang, "mounting.title"), t(lang, "mounting.intro")) : {};
}

type T = { en: string; hu: string };
const DIMS: { k: string; title: T; text: T }[] = [
  {
    k: "A",
    title: { en: "Outline (body)", hu: "Körvonal (test)" },
    text: { en: "The largest outer size of the device. The trim (frame) must cover the wall opening around it.", hu: "A készülék legnagyobb külmérete. A takarókeretnek körben le kell fednie a falnyílást." },
  },
  {
    k: "B",
    title: { en: "Pocket (recess)", hu: "Fészek" },
    text: { en: "Outline plus a gap on every side. Start from a test piece, never from the diagonal.", hu: "Körvonal plusz körben egy rés. Próbatestből indulj, sosem a képátlóból." },
  },
  {
    k: "C",
    title: { en: "Window", hu: "Ablak" },
    text: { en: "The visible opening of the front. It must not cut into the active image, and it may rest only on an edge that can carry load.", hu: "Az előlap látható nyílása. Nem lóghat bele az aktív képbe, és csak terhelhető peremen fekhet fel." },
  },
  {
    k: "D",
    title: { en: "Active image", hu: "Aktív kép" },
    text: { en: "Measure all four image edges from two shared reference edges of the glass. Hole positions can never be calculated from the diagonal.", hu: "Mind a négy képszélt az üveg két közös bázisélétől mérd. Furathelyet sosem lehet a képátlóból számolni." },
  },
];

const STEPS: { title: T; text: T }[] = [
  { title: { en: "Drawing source", hu: "Rajzforrás" }, text: { en: "Note the full model name, the touch layer and the PCB revision. Check the scale of STEP and DXF files against one real measurement; STL is a mesh, so measure hole centres separately.", hu: "Jegyezd fel a teljes típusnevet, az érintőréteget és a NYÁK-revíziót. A STEP és DXF méretarányát egy valódi méréssel ellenőrizd; az STL háló, ezért a furatközepeket külön mérd." } },
  { title: { en: "Parameters", hu: "Paraméterek" }, text: { en: "Keep bodyW, bodyH, depth, gap, glassOffsetX and glassOffsetY in a spreadsheet. Pocket width = bodyW + 2 × gap. Store X, Y, diameter and the reference edge of every hole.", hu: "A bodyW, bodyH, depth, gap, glassOffsetX és glassOffsetY értékét táblázatban tartsd. Fészekszélesség = bodyW + 2 × rés. Minden furatnál tárold az X, Y, átmérő és bázisél adatát." } },
  { title: { en: "Fit coupon", hu: "Illesztési próbatest" }, text: { en: "Print two corners and one port opening in the final material and orientation, with 0.20 / 0.30 / 0.40 mm per side. Choose the fit that holds without preload.", hu: "Nyomtass két sarkot és egy portnyílást a végleges anyagból és tájolásban, oldalanként 0,20 / 0,30 / 0,40 mm réssel. Azt válaszd, amelyik előfeszítés nélkül tart." } },
  { title: { en: "Assembly", hu: "Összeszerelés" }, text: { en: "Carry the board on standoffs, never on the glass. Keep the front removable and the reset button reachable. Strain-relieve cables at the back and keep metal away from the antenna.", hu: "A panelt távtartók hordozzák, sosem az üveg. Az előlap legyen levehető, a reset gomb elérhető. A kábeleket hátul tehermentesítsd, és fémet ne vigyél az antenna közelébe." } },
  { title: { en: "Power and PoE", hu: "Táp és PoE" }, text: { en: "An Ethernet port alone does not mean PoE. Use a documented PoE input or a compatible active splitter, and measure the peak current at full brightness with radio traffic.", hu: "Az Ethernet-port önmagában nem jelent PoE-t. Dokumentált PoE-bemenetet vagy kompatibilis aktív leválasztót használj, és mérd meg a csúcsáramot teljes fényerőn, rádióforgalom mellett." } },
  { title: { en: "Thermal check", hu: "Hőpróba" }, text: { en: "Log the temperature in the final position with the back fitted until it is stable. Give the air a lower and an upper path, and compare a separated room probe with an external reference.", hu: "A végleges helyen, felszerelt hátlappal naplózd a hőmérsékletet, amíg beáll. A levegőnek legyen alsó és felső útja; a leválasztott szobaszenzort külső referenciával vesd össze." } },
];

const DOOM: { size: string; code: string; title: T; layout: T; behaviour: T; test: T }[] = [
  {
    size: "4″",
    code: "D005",
    title: { en: "Room thermostat", hu: "Szobatermosztát" },
    layout: { en: "Measured room temperature in the centre, the target below it, large +/– buttons.", hu: "Középen a mért hőfok, alatta a célérték, nagy +/– gombok." },
    behaviour: { en: "Each tap changes the target by 0.5 °C if the climate entity supports that step. Show the target read back from Home Assistant, not the value you sent.", hu: "Egy érintés 0,5 °C-kal lépteti a célértéket, ha a climate entitás támogatja. A Home Assistantból visszaolvasott célt mutasd, ne az elküldött értéket." },
    test: { en: "Unplug the external sensor: the panel must show the fault instead of an old value.", hu: "Húzd ki a külső szenzort: a panel a hibát mutassa, ne a régi értéket." },
  },
  {
    size: "5″",
    code: "D009",
    title: { en: "Room control", hu: "Helyiségvezérlés" },
    layout: { en: "Lights, blinds, climate and scenes on one page; the blind STOP button is always visible.", hu: "Világítás, redőny, klíma és jelenetek egy oldalon; a redőny STOP gombja mindig látszik." },
    behaviour: { en: "While a switch command is pending, a second quick tap must not send another one.", hu: "Függőben lévő kapcsolásnál a második gyors érintés ne küldjön újabb parancsot." },
    test: { en: "Double-tap a light and check the HA logbook: one command only.", hu: "Koppints duplán egy lámpára, és nézd meg a HA naplóját: csak egy parancs menjen ki." },
  },
  {
    size: "7″",
    code: "D012",
    title: { en: "Living room", hu: "Nappali" },
    layout: { en: "Rooms on the left, scenes of the selected room on the right.", hu: "Bal oldalt a szobák, jobb oldalt a kiválasztott tér jelenetei." },
    behaviour: { en: "Send thinned-out data to the energy chart. When the connection is lost, dim the values and show the time of the last update.", hu: "Az energiaábrához ritkított adatot küldj. Kapcsolatvesztéskor halványítsd az értékeket, és mutasd az utolsó frissítés idejét." },
    test: { en: "Stop Home Assistant for a minute: stale values dim and show their timestamp.", hu: "Állítsd le egy percre a Home Assistantot: az elavult értékek elhalványulnak és időbélyeget kapnak." },
  },
  {
    size: "10.1″",
    code: "D016",
    title: { en: "Whole home", hu: "Teljes lakás" },
    layout: { en: "One page per floor, with a separate strip for open windows/doors and leaks.", hu: "Szintenként egy oldal, külön nyitás- és szivárgásjelző sávval." },
    behaviour: { en: "If your existing HA cards matter, choose a browser-based host instead of an ESP32 UI.", hu: "Ha a meglévő HA-kártyák fontosak, ESP32-felület helyett böngészős gépet válassz." },
    test: { en: "At night, try the minimum brightness and waking the screen by touch.", hu: "Éjszaka próbáld ki a minimális fényerőt és az érintéses ébresztést." },
  },
];

const STACK: { title: string; text: T }[] = [
  { title: "ESPHome + LVGL", text: { en: "Views written in YAML; states come from HA over the native API, buttons request actions (enable HA actions for the device). Start with a read-only test.", hu: "Nézetek YAML-ben; az állapotok a natív API-n jönnek a HA-ból, a gombok műveletet kérnek (engedélyezd az eszköznek a HA-műveleteket). Csak olvasó teszttel kezdj." } },
  { title: "SquareLine / EEZ Studio", text: { en: "Visual design of one view. Match the LVGL major version, fonts and colour depth. The generated C/C++ needs integration; it is not ESPHome YAML.", hu: "Egy nézet vizuális tervezése. Egyezzen az LVGL főverzió, a betűk és a színmélység. A generált C/C++ kódot integrálni kell; nem ESPHome-YAML." } },
  { title: "Arduino + LVGL", text: { en: "Start from the vendor demo: display flush, touch and timing first, MQTT state and command topics after. Refresh the state after reconnecting.", hu: "A gyártói demóból indulj: előbb a kijelzőfrissítés, az érintés és az időzítés, utána az MQTT állapot- és parancstémák. Újrakapcsolódás után frissítsd az állapotot." } },
  { title: "ESP-IDF", text: { en: "For custom timing, DMA or memory layout. One RGB565 frame of 800 × 480 needs 768 000 bytes; two full buffers need twice that, before widgets and images.", hu: "Egyedi időzítéshez, DMA-hoz vagy memóriakiosztáshoz. Egy 800 × 480-as RGB565 képkocka 768 000 bájt; két teljes puffer ennek kétszerese, widgetek és képek nélkül." } },
  { title: "Nextion / DWIN", text: { en: "The HMI draws the UI. Verify one round trip of a variable first. The two serial protocols differ; check TTL versus RS-232 before connecting.", hu: "A HMI rajzolja a felületet. Először egy változó oda-vissza útját ellenőrizd. A két soros protokoll eltér; csatlakoztatás előtt nézd meg, TTL vagy RS-232." } },
  { title: "Raspberry Pi + browser", text: { en: "The existing HA dashboard in a kiosk browser, with a dedicated limited HA user. Test login, reboot and network loss.", hu: "A meglévő HA-irányítópult kioszk böngészőben, külön korlátozott HA-felhasználóval. Próbáld ki a bejelentkezést, az újraindítást és a hálózatvesztést." } },
];

export default async function MountingPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const L = (x: T) => x[lang];
  const H = lang === "hu";
  const dispByCode = (c: string) => catalog.displays.find((d) => d.code === c);
  return (
    <>
      <PageTitle title={t(lang, "mounting.title")} intro={t(lang, "mounting.intro")} />
      <Section id="dims" title={H ? "Négy külön méret" : "Four separate dimensions"}>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,26rem)_1fr]">
          <Illustration lang={lang} src="/figures/ed2/mounting.svg" code="77" name={H ? "beépítési rajz" : "mounting plan"} caption={H ? "A körvonal, B fészek, C ablak, D aktív kép – a kiadvány 77. oldaláról" : "A outline, B pocket, C window, D active image – from page 77 of the publication"} />
          <dl className="grid gap-3 sm:grid-cols-2">
            {DIMS.map((d) => (
              <div key={d.k} className="card p-3">
                <dt className="font-semibold text-navy-900">
                  <span className="badge badge-info mr-1 font-mono">{d.k}</span> {L(d.title)}
                </dt>
                <dd className="mt-1 text-sm text-slate-700">{L(d.text)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Callout kind="info" title={H ? "Mélység, kábelút, süllyesztés" : "Depth, cable path, flush mounting"}>
          <p>
            {H
              ? "Mérd meg a hátoldal legmagasabb alkatrészét, a bedugott csatlakozót és a szükséges kábelhajlítást, és próbáld ki az USB és a microSD kivételét a végleges szerelési irányból. Süllyesztés előtt ellenőrizd a doboz belméretét, furattávját és mélységét – az EU-dobozba illeszkedés nincs igazolva. Ha a dugó feszül, tervezz kiemelőkeretet szerelőfedéllel."
              : "Measure the tallest rear part, the plugged-in connector and the cable bend it needs, and try removing USB and microSD from the final mounting direction. Before flush mounting check the inner size, screw pitch and depth of the box – fit into an EU wall box is not verified. If the plug is under stress, design a surface spacer with a service cover."}
          </p>
        </Callout>
      </Section>
      <Section id="gap" title={H ? "Réskalkulátor és mérési lap" : "Gap calculator and measurement sheet"}>
        <Suspense fallback={<p aria-busy="true">{t(lang, "search.loading")}</p>}>
          <MountingTool lang={lang} />
        </Suspense>
      </Section>
      <Section id="freecad" title={H ? "Nyomtatható keret FreeCAD-ben – hat lépés" : "Printable bezel in FreeCAD – six steps"}>
        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={i} className="card p-3">
              <h3 className="font-semibold text-navy-900">
                <span className="font-mono text-teal-600">{String(i + 1).padStart(2, "0")}</span> {L(s.title)}
              </h3>
              <p className="mt-1 text-sm text-slate-700">{L(s.text)}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="stack" title={H ? "Melyik szoftveres út?" : "Which software stack?"}>
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {STACK.map((s) => (
            <li key={s.title} className="card p-3">
              <h3 className="font-semibold text-navy-900">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-700">{L(s.text)}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="doomester" title={H ? "Mintaprojekt: DOOMester – négy kezelőpanel-terv" : "Sample project: DOOMester – four panel designs"}>
        <p className="mb-3 max-w-3xl text-slate-700">
          {H
            ? "Négy méret, négy feladat, ugyanazzal a szemlélettel: a panel mindig a Home Assistantból visszaolvasott állapotot mutatja, és látható, ha az adat elavult. Mindegyik tervhez tartozik egy kipróbálható ellenőrzés."
            : "Four sizes, four jobs, one approach: the panel always shows the state read back from Home Assistant, and stale data is visible. Every design comes with a test you can actually run."}
        </p>
        <ul className="grid gap-3 md:grid-cols-2">
          {DOOM.map((x) => {
            const d = dispByCode(x.code);
            return (
              <li key={x.code} className="card p-4" data-testid="doomester">
                <h3 className="font-semibold text-navy-900">
                  {x.size} {L(x.title)}
                </h3>
                <dl className="mt-2 space-y-1 text-sm">
                  <div>
                    <dt className="inline font-semibold">{H ? "Elrendezés: " : "Layout: "}</dt>
                    <dd className="inline">{L(x.layout)}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">{H ? "Viselkedés: " : "Behaviour: "}</dt>
                    <dd className="inline">{L(x.behaviour)}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">✓ {H ? "Próba: " : "Test: "}</dt>
                    <dd className="inline">{L(x.test)}</dd>
                  </div>
                </dl>
                {d && (
                  <p className="mt-2 text-sm">
                    <Link href={`/${lang}/displays/${d.id}`} className="chip no-underline">
                      <span className="font-mono text-xs">{x.code}</span> {d.name}
                    </Link>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-sm text-slate-600">📘 {t(lang, "guide.page", { p: 80 })}</p>
      </Section>
    </>
  );
}
