/** Server components shared by the board, display and module sheets of edition 2. */
import type { Board, Display, Lang, Links, Mech } from "@/lib/types";
import { fmtNum } from "@/lib/i18n";
import { svgSize } from "@/lib/figures";
import { ZoomImage } from "./client/ZoomImage";

const L = (lang: Lang, en: string, hu: string) => (lang === "hu" ? hu : en);

/** Bilingual alt text of an edition 2 illustration, by the kind the author's manifest gives it. */
export function illustrationAlt(lang: Lang, code: string, name: string): string {
  const c = code[0];
  if (c === "B") return L(lang, `Signal map of ${name}: selected signals and their GPIO numbers (not a full pinout)`, `${name} jelzéstérképe: kiválasztott jelek és GPIO-számaik (nem teljes lábkiosztás)`);
  if (c === "D") return L(lang, `Schematic interface mock-up of ${name} (not a photo, not to scale)`, `${name} sematikus felületmintája (nem fotó, nem méretarányos)`);
  if (c === "R") return L(lang, `Wiring diagram of ${name} to the reference ESP32 board`, `${name} bekötési ábrája a referencia ESP32-panelhez`);
  return L(lang, `Illustration of ${name}`, `${name} ábrája`);
}

export function Illustration({ lang, src, code, name, caption }: { lang: Lang; src: string; code: string; name: string; caption?: string }) {
  const { w, h } = svgSize(src);
  return (
    <div className="figure-frame max-w-xl">
      <ZoomImage
        src={src}
        alt={illustrationAlt(lang, code, name)}
        width={w}
        height={h}
        caption={caption ?? `${code} · ${L(lang, "illustration from the publication (edition 2)", "ábra a kiadványból (2. kiadás)")}`}
        zoomLabel={L(lang, "Enlarge", "Nagyítás")}
        closeLabel={L(lang, "Close", "Bezárás")}
      />
    </div>
  );
}

const mm = (lang: Lang, v: (number | null)[] | null | undefined) => (v ? v.map((x) => (x == null ? "?" : fmtNum(lang, x))).join(" × ") + " mm" : null);

export function MechBlock({ lang, mech, outline }: { lang: Lang; mech: Mech | null | undefined; outline?: (number | null)[] | null }) {
  const rows: [string, string | null][] = [
    [L(lang, "Body (outer size)", "Test (külméret)"), mm(lang, mech?.bodyMm ?? outline ?? null)],
    [L(lang, "Active area", "Aktív képterület"), mm(lang, mech?.activeMm)],
    [L(lang, "Glass", "Üveg"), mm(lang, mech?.glassMm)],
    [L(lang, "Mounting holes", "Rögzítőfuratok"), mech?.holes.length ? mech.holes.map((h) => `(${fmtNum(lang, h.x)}; ${fmtNum(lang, h.y)}) ⌀${fmtNum(lang, h.d)}`).join(", ") : null],
  ];
  return (
    <div className="card overflow-x-auto">
      <table className="tbl text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td>{v ?? <span className="text-slate-500 italic">{L(lang, "not measured / not published", "nincs mérve / nincs közzétéve")}</span>}</td>
            </tr>
          ))}
          {mech?.drawing && (
            <tr>
              <th scope="row">{L(lang, "Drawing", "Rajz")}</th>
              <td>
                <a href={mech.drawing} target="_blank" rel="noopener noreferrer">
                  {L(lang, "Manufacturer drawing", "Gyártói rajz")} ↗
                </a>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="border-t border-slate-200 p-2 text-xs text-slate-600">
        {L(
          lang,
          "The outer size is not a cut-out size. Measure the real device before you cut or print; never derive a cut-out from the diagonal.",
          "A külméret nem kivágási méret. Vágás vagy nyomtatás előtt mérd le a valódi eszközt; kivágást sosem számolj a képátlóból.",
        )}
      </p>
    </div>
  );
}

export function LinksList({ lang, links }: { lang: Lang; links: Links | undefined }) {
  const items: [string, string | null | undefined][] = [
    [L(lang, "Product page", "Termékoldal"), links?.product],
    [L(lang, "Documentation", "Dokumentáció"), links?.docs],
    [L(lang, "Schematic", "Kapcsolási rajz"), links?.schematic],
    [L(lang, "Manufacturer pinout image", "Gyártói lábkiosztás-kép"), links?.pinoutImage],
    [L(lang, "CAD / 3D files", "CAD / 3D fájlok"), links?.cad],
  ];
  const have = items.filter(([, u]) => !!u);
  if (!have.length) return null;
  return (
    <ul className="space-y-1 text-sm">
      {have.map(([k, u]) => (
        <li key={k}>
          <a href={u!} target="_blank" rel="noopener noreferrer">
            {k} ↗
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Photos: an openly licensed file is shown with its credit; anything else is only linked. */
export function PhotoBlock({ lang, b }: { lang: Lang; b: Board }) {
  if (!b.photo && !b.espboards) return null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {b.photo && (
        <figure className="card p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.photo.url} alt={L(lang, `Photo of ${b.name}`, `${b.name} fotója`)} loading="lazy" className="figure-img max-h-80 w-full rounded object-contain" />
          <figcaption className="mt-1 text-xs text-slate-600">
            📷 {b.photo.author} ·{" "}
            <a href={b.photo.page} target="_blank" rel="noopener noreferrer">
              {L(lang, "source", "forrás")}
            </a>{" "}
            · {b.photo.license}
          </figcaption>
        </figure>
      )}
      {b.espboards?.pinout && (
        <figure className="card p-2">
          <a href={b.espboards.pinout} target="_blank" rel="noopener noreferrer" className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={b.espboards.pinout}
              alt={L(lang, `Pinout diagram of ${b.name} by ESPboards`, `${b.name} lábkiosztás-ábrája (ESPboards)`)}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="figure-img max-h-80 w-full rounded object-contain"
            />
          </a>
          <figcaption className="mt-1 text-xs text-slate-600">
            {L(lang, "Pinout diagram by", "Lábkiosztás-ábra:")}{" "}
            <a href={b.espboards.page} target="_blank" rel="noopener noreferrer">
              ESPboards
            </a>
            ,{" "}
            <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener noreferrer">
              CC BY-NC 4.0
            </a>
            . {L(lang, "Shown from the ESPboards server, not copied.", "Az ESPboards szerveréről jelenik meg, nem másoltuk.")}
          </figcaption>
        </figure>
      )}
      {b.espboards?.photoPage && !b.photo && (
        <p className="text-sm">
          📷{" "}
          <a href={b.espboards.photoPage} target="_blank" rel="noopener noreferrer">
            {L(lang, "Product photo on ESPboards", "Termékfotó az ESPboards oldalán")} ↗
          </a>{" "}
          <span className="text-slate-600">{L(lang, "(link only: the photo has no republication permission)", "(csak link: a fotó újraközlése nem engedélyezett)")}</span>
        </p>
      )}
    </div>
  );
}

export function displayRows(lang: Lang, d: Display, famName: (id: string) => string): [string, string][] {
  const rows: [string, string | null][] = [
    [L(lang, "Diagonal", "Átló"), d.inch != null ? `${fmtNum(lang, d.inch)}″` : null],
    [L(lang, "Resolution", "Felbontás"), d.px ? `${d.px[0]} × ${d.px[1]}${d.aspect ? ` (${d.aspect})` : ""}` : null],
    [L(lang, "Panel", "Panel"), d.tech],
    [L(lang, "Display bus", "Kijelzőbusz"), d.iface],
    [L(lang, "Driver IC", "Meghajtó IC"), d.driverIc],
    [L(lang, "Touch", "Érintés"), d.touch === "none" ? L(lang, "none", "nincs") : d.touch ? `${d.touch === "yes" ? L(lang, "yes", "van") : d.touch}${d.touchIc ? ` · ${d.touchIc}` : ""} · ${L(lang, "not tested", "nem tesztelt")}` : null],
    [L(lang, "SoC", "SoC"), d.family ? famName(d.family) : null],
    [L(lang, "PSRAM", "PSRAM"), d.psramMB != null ? `${d.psramMB} MB` : null],
    [L(lang, "Network", "Hálózat"), d.network.length ? d.network.join(", ") : null],
    [L(lang, "microSD", "microSD"), d.sd == null ? null : d.sd ? L(lang, "yes", "van") : L(lang, "no", "nincs")],
    [L(lang, "ESPHome display profile", "ESPHome-kijelzőprofil"), d.displayProfile ? `${d.displayProfile} · ${L(lang, "named in the publication, check against the board revision", "a kiadvány nevezi meg, a panelrevízióval vesd össze")}` : L(lang, "not identified", "nincs azonosítva")],
  ];
  return rows.map(([k, v]) => [k, v ?? "?"]);
}
