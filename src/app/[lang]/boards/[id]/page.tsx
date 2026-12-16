import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { t, l, isLang } from "@/lib/i18n";
import { catalog, boardById } from "@/lib/data";
import { pageMeta } from "@/lib/meta";
import { Callout, OriginBadge, PageTitle, Section, StatusBadge } from "@/components/ui";
import { Pinout } from "@/components/client/Pinout";
import { Illustration, LinksList, MechBlock, PhotoBlock } from "@/components/Hardware";
import type { Board } from "@/lib/types";
import { fmtNum } from "@/lib/i18n";

function extraRows(lang: Lang, b: Board): [string, string][] {
  const H = lang === "hu";
  const yn = (v: boolean | null | undefined) => (v == null ? null : v ? (H ? "van" : "yes") : H ? "nincs" : "no");
  const rows: [string, string | null | undefined][] = [
    [H ? "Modul" : "Module", b.module],
    [H ? "Társprocesszor" : "Co-processor", b.coprocessor ? `${b.coprocessor.chip} – ${b.coprocessor.role[lang]}` : null],
    [H ? "USB-csatlakozó" : "USB connector", b.usbConnector],
    [H ? "Kijelző" : "Display", b.display ? [b.display.inch != null ? `${fmtNum(lang, b.display.inch)}″` : null, b.display.px ? `${b.display.px[0]}×${b.display.px[1]}` : null, b.display.tech, b.display.iface, b.display.touch && b.display.touch !== "none" ? `${H ? "érintés" : "touch"}: ${b.display.touch}${b.display.touchIc ? ` (${b.display.touchIc})` : ""}` : null].filter(Boolean).join(" · ") : b.display === false ? (H ? "nincs" : "none") : null],
    ["Ethernet", b.ethernet ? `${b.ethernet.phy ?? "PHY ?"}${b.ethernet.poe ? " · PoE" : b.ethernet.poe === false ? (H ? " · PoE nélkül" : " · no PoE") : ""}` : b.ethernet === false ? (H ? "nincs" : "none") : null],
    [H ? "Akkumulátor" : "Battery", b.battery ? `${b.battery.charger ? (H ? "töltővel" : "with charger") : H ? "töltő nélkül" : "no charger"}${b.battery.connector ? ` · ${b.battery.connector}` : ""}${b.battery.notes ? ` · ${b.battery.notes[lang]}` : ""}` : b.battery === false ? (H ? "nincs" : "none") : null],
    [H ? "Kamera" : "Camera", typeof b.camera === "string" ? b.camera : b.camera === false ? (H ? "nincs" : "none") : null],
    [H ? "Hang" : "Audio", b.audio ? [b.audio.mic && `${H ? "mikrofon" : "mic"}: ${b.audio.mic}`, b.audio.codec && `codec: ${b.audio.codec}`, b.audio.speaker ? (typeof b.audio.speaker === "string" ? b.audio.speaker : H ? "hangszóró" : "speaker") : null].filter(Boolean).join(" · ") || (H ? "van" : "yes") : b.audio === false ? (H ? "nincs" : "none") : null],
    ["microSD", yn(b.sd)],
    [H ? "IO-bővítő" : "IO expander", b.ioExpander],
    ["RS485", yn(b.rs485)],
    ["CAN", yn(b.can)],
    ["LoRa", typeof b.lora === "string" ? b.lora : b.lora === false ? (H ? "nincs" : "none") : null],
    [H ? "Szabad GPIO" : "Free GPIO", b.gpioFree != null ? String(b.gpioFree) : null],
    [H ? "Méret" : "Size", b.dimsMm ? b.dimsMm.map((v) => (v == null ? "?" : fmtNum(lang, v))).join(" × ") + " mm" : null],
    [H ? "Táplálás" : "Power", b.power?.[lang]],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]);
}

export const dynamicParams = false;
export const generateStaticParams = () => catalog.boards.map((b) => ({ id: b.id }));
type P = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: P) {
  const { lang, id } = await params;
  const b = boardById(id);
  return isLang(lang) && b ? pageMeta(lang, `/boards/${id}`, b.name, l(lang, b.text.summary)) : {};
}

export default async function BoardPage({ params }: P) {
  const { lang: lg, id } = await params;
  const b = boardById(id);
  if (!b || !isLang(lg)) notFound();
  const lang: Lang = lg;
  const fam = catalog.families.find((f) => f.id === b.family);
  const po = b.pinout ? catalog.pinouts[b.pinout] : undefined;
  const interactive = po && po.interactive !== false;
  const tasks = catalog.tasks.filter((x) => x.boards?.includes(b.id));
  const display = catalog.displays.find((d) => d.board === b.id);
  return (
    <article>
      <nav className="mb-3 text-sm">
        <Link href={`/${lang}/boards`}>← {t(lang, "boards.title")}</Link>
      </nav>
      <PageTitle title={b.name}>
        <div className="mt-2 flex flex-wrap gap-2">
          <OriginBadge lang={lang} origin={b.origin} page={b.page} />
          {b.code && <span className="badge badge-info font-mono">{b.code}</span>}
          {b.vendor && <span className="badge badge-muted">{b.vendor}</span>}
          {b.depth === "sheet" && <span className="badge badge-warn">📘 {lang === "hu" ? "kiadványlap, gyártói adatok nélkül" : "publication sheet, no manufacturer record yet"}</span>}
          {b.status === "discontinued" && <span className="badge badge-err">{lang === "hu" ? "gyártása megszűnt" : "discontinued"}</span>}
          {b.reference && <span className="badge badge-ok">★ {t(lang, "boards.reference")}</span>}
          {b.status === "needs-check" && <span className="badge badge-warn">⚠ {t(lang, "cert.needs-check")}</span>}
        </div>
      </PageTitle>
      <p className="max-w-3xl">{l(lang, b.text.summary)}</p>
      <div className="mt-4 card overflow-x-auto">
        <table className="tbl">
          <tbody>
            <tr>
              <th scope="row">{t(lang, "boards.family")}</th>
              <td>
                {fam?.name} {fam && `· ${fam.cpu} · ${fam.mhz} MHz`}
              </td>
            </tr>
            <tr>
              <th scope="row">{t(lang, "boards.radios")}</th>
              <td>{(b.radios ?? fam?.radios ?? []).map((r) => catalog.radios[r]?.[lang] ?? r).join(", ")}</td>
            </tr>
            {b.esphome && (
              <tr>
                <th scope="row">{t(lang, "boards.esphomeBoard")}</th>
                <td>
                  <code>board: {b.esphome.board ?? "?"}</code> · <code>variant: {b.esphome.variant}</code> <StatusBadge lang={lang} st={b.esphome.st as "ver"} />
                </td>
              </tr>
            )}
            {b.usb && (
              <tr>
                <th scope="row">{t(lang, "boards.usb")}</th>
                <td>{b.usb}</td>
              </tr>
            )}
            {b.flash && (
              <tr>
                <th scope="row">{t(lang, "boards.flash")}</th>
                <td>{b.flash}</td>
              </tr>
            )}
            {b.psram !== undefined && (
              <tr>
                <th scope="row">{t(lang, "boards.psram")}</th>
                <td>{typeof b.psram === "boolean" ? t(lang, b.psram ? "common.yes" : "common.no") : b.psram}</td>
              </tr>
            )}
            {extraRows(lang, b).map(([k, v]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Callout kind="warn" title={t(lang, "boards.limits")}>
        <p>{l(lang, b.text.limits)}</p>
      </Callout>
      {b.text.example && (
        <Callout kind="info" title={t(lang, "boards.example")}>
          <p>{l(lang, b.text.example)}</p>
        </Callout>
      )}

      {b.note && b.note.en !== b.text.summary.en && b.note.en !== b.text.example?.en && (
        <Callout kind="info" title={lang === "hu" ? "A kiadvány megjegyzése" : "Publication note"}>
          <p>{l(lang, b.note)}</p>
        </Callout>
      )}
      {display && (
        <p className="mt-3">
          <Link className="btn" href={`/${lang}/displays/${display.id}`}>
            🖥 {lang === "hu" ? "Kijelző-adatlap és beépítés" : "Display sheet and mounting"}
          </Link>
        </p>
      )}
      {(b.photo || b.espboards || b.illustration) && (
        <Section id="images" title={lang === "hu" ? "Képek és ábrák" : "Images and drawings"}>
          <PhotoBlock lang={lang} b={b} />
          {b.illustration && b.code && (
            <div className="mt-4">
              <Illustration lang={lang} src={b.illustration} code={b.code} name={b.name} />
            </div>
          )}
        </Section>
      )}
      {b.signals && b.signals.length > 0 && (
        <Section id="signals" title={lang === "hu" ? "Kiválasztott jelek (nem teljes lábkiosztás)" : "Selected signals (not a full pinout)"}>
          <ul className="flex flex-wrap gap-2">
            {b.signals.map((x) => (
              <li key={x.role + x.gpio} className="chip">
                {x.role}: <span className="font-mono">GPIO{x.gpio}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-600">
            {lang === "hu"
              ? "Ezek a panel belső buszának jelei, nem szabad GPIO-k és nem csatlakozókiosztás. Bekötési javaslat csak az adott revízió igazolt kapcsolási rajzával."
              : "These are signals of the on-board bus, not free GPIOs and not a connector pin-out. Wiring advice only with a verified schematic of this revision."}
          </p>
        </Section>
      )}
      {(b.mech || b.dimsMm) && (
        <Section id="mech" title={t(lang, "nav.mounting")}>
          <MechBlock lang={lang} mech={b.mech} outline={b.dimsMm} />
        </Section>
      )}

      <Section id="pinout" title={t(lang, "boards.pinout")}>
        {interactive && po ? (
          <>
            <Suspense>
              <Pinout p={po} lang={lang} />
            </Suspense>
            <p className="mt-3">
              <Link className="btn" href={`/${lang}/planner?board=${b.id}`}>
                🔌 {t(lang, "nav.planner")}
              </Link>
            </p>
          </>
        ) : (
          <Callout kind="warn" title={t(lang, "planner.needsCheck")}>
            <p>{t(lang, "boards.noPinout")}</p>
          </Callout>
        )}
      </Section>

      {b.keyPins && b.keyPins.length > 0 && (
        <Section id="keypins" title={t(lang, "boards.keyPins")}>
          <ul className="flex flex-wrap gap-2">
            {b.keyPins.map(([name, gpio], i) => (
              <li key={i} className="chip">
                {name}: <span className="font-mono">GPIO{gpio}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {tasks.length > 0 && (
        <Section id="tasks" title={t(lang, "tasks.title")}>
          <ul className="flex flex-wrap gap-2">
            {tasks.map((x) => (
              <li key={x.id}>
                <Link href={`/${lang}/tasks/${x.id}`} className="chip no-underline">
                  {l(lang, x.title)}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section id="sources" title={t(lang, "module.sources")}>
        <ul className="space-y-1 text-sm">
          {b.page && (
            <li>
              📘 <Link href={`/${lang}/guide/${b.page}`}>{t(lang, "guide.page", { p: b.page })}</Link>
            </li>
          )}
          <li>
            <LinksList lang={lang} links={b.links} />
          </li>
          {b.src.map((s) => (
            <li key={s.u} className="flex flex-wrap items-center gap-2">
              <a href={s.u} target="_blank" rel="noopener noreferrer">
                {s.t}
              </a>
              <StatusBadge lang={lang} st={s.st} />
            </li>
          ))}
        </ul>
      </Section>
    </article>
  );
}
