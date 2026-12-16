import Link from "next/link";
import { Suspense } from "react";
import type { Lang } from "@/lib/types";
import { t, isLang } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { Callout, PageTitle, Section } from "@/components/ui";
import { HwExplorer } from "@/components/client/HwExplorer";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return isLang(lang) ? pageMeta(lang, "/displays", t(lang, "displays.title"), t(lang, "displays.intro")) : {};
}

const UI_PATHS = [
  {
    icon: "🖐",
    title: { en: "Local LVGL on the ESP32", hu: "Helyi LVGL az ESP32-n" },
    text: {
      en: "ESPHome draws the screen itself (display + touchscreen + lvgl). Works without the browser and keeps running when Home Assistant restarts; every page and button is written in YAML. Needs PSRAM for large RGB/DSI panels.",
      hu: "Az ESPHome maga rajzolja a képernyőt (display + touchscreen + lvgl). Böngésző nélkül működik, és Home Assistant újraindításkor is fut; minden oldalt és gombot YAML-ben írsz meg. Nagy RGB/DSI paneleknél PSRAM kell.",
    },
    when: { en: "Thermostat, room control, fixed wall panel.", hu: "Termosztát, helyiségvezérlés, fix fali panel." },
  },
  {
    icon: "🔌",
    title: { en: "Serial HMI (Nextion, DWIN)", hu: "Soros HMI (Nextion, DWIN)" },
    text: {
      en: "The screen logic and graphics live on the panel and are made in the vendor's editor; the ESP32 only exchanges values over UART. Little load on the ESP32, but two tools to maintain and a vendor-specific protocol.",
      hu: "A képernyő logikája és grafikája a panelen fut, a gyártó szerkesztőjében készül; az ESP32 csak értékeket cserél UART-on. Kevés terhelés az ESP32-n, de két eszközt kell karbantartani, és a protokoll gyártófüggő.",
    },
    when: { en: "Large screen on a small ESP32, existing HMI projects.", hu: "Nagy képernyő kis ESP32-vel, meglévő HMI-projektek." },
  },
  {
    icon: "🌐",
    title: { en: "Browser Home Assistant dashboard", hu: "Böngészős Home Assistant-irányítópult" },
    text: {
      en: "A tablet or a Linux/Android panel shows the normal HA dashboard in a browser. All existing cards work, but it depends on the network and on Home Assistant, and it is not an ESP32 task.",
      hu: "Tablet vagy Linux/Android panel böngészőben mutatja a megszokott HA-irányítópultot. Minden meglévő kártya működik, de hálózattól és Home Assistanttól függ, és nem ESP32-feladat.",
    },
    when: { en: "Whole-home overview with existing cards.", hu: "Teljes lakásnézet meglévő kártyákkal." },
  },
];

export default async function DisplaysPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const L = (x: { en: string; hu: string }) => x[lang];
  return (
    <>
      <PageTitle title={t(lang, "displays.title")} intro={t(lang, "displays.intro")} />
      <Section id="paths" title={lang === "hu" ? "Három külön út a kezelőfelülethez" : "Three separate ways to build the UI"}>
        <ul className="grid gap-3 md:grid-cols-3">
          {UI_PATHS.map((p) => (
            <li key={p.icon} className="card p-4">
              <h3 className="font-semibold text-navy-900">
                <span aria-hidden>{p.icon}</span> {L(p.title)}
              </h3>
              <p className="mt-1 text-sm text-slate-700">{L(p.text)}</p>
              <p className="mt-2 text-sm">
                <strong>{lang === "hu" ? "Mikor:" : "When:"}</strong> {L(p.when)}
              </p>
            </li>
          ))}
        </ul>
        <Callout kind="warn" title={lang === "hu" ? "Mit jelent a lista" : "How to read the list"}>
          <ul className="list-disc space-y-1 pl-5">
            <li>{lang === "hu" ? "Az érintés egyik eszközön sincs tesztelve; a kijelzőprofil nem igazolja az érintést." : "Touch is not tested on any device; a display profile does not prove touch."}</li>
            <li>{lang === "hu" ? "A „nincs azonosítva” profil azt jelenti: nem találtunk hozzá ESPHome-modellt – nem azt, hogy nem működik." : "“Not identified” means no ESPHome model was found – not that it cannot work."}</li>
            <li>{lang === "hu" ? "Közös SPI-buszon minden eszköznek külön CS-láb kell; közös I²C-n ellenőrizd a címütközést." : "On a shared SPI bus every device needs its own CS line; on a shared I²C bus check for address conflicts."}</li>
            <li>{lang === "hu" ? "Az 5 V-os táp nem jelenti, hogy a GPIO 5 V-tűrő." : "A 5 V supply does not mean the GPIO is 5 V tolerant."}</li>
          </ul>
        </Callout>
      </Section>
      <Section id="list" title={lang === "hu" ? `Kijelzők (${catalog.displays.length})` : `Displays (${catalog.displays.length})`}>
        <Suspense fallback={<p aria-busy="true">{t(lang, "search.loading")}</p>}>
          <HwExplorer lang={lang} mode="displays" />
        </Suspense>
        <noscript>
          <ul className="grid gap-1 sm:grid-cols-2">
            {catalog.displays.map((d) => (
              <li key={d.id}>
                <Link href={`/${lang}/displays/${d.id}`}>{d.name}</Link>
              </li>
            ))}
          </ul>
        </noscript>
      </Section>
      <p className="text-sm">
        📐 <Link href={`/${lang}/mounting`}>{t(lang, "nav.mounting")}</Link>
      </p>
    </>
  );
}
