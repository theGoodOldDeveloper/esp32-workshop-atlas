import type { Gpio, ModulLab, Par } from "./sema.ts";

export const gpioNev = (g: Gpio) => (typeof g === "number" ? `GPIO${g}` : g);

/** Melyik DevKit-lábszám helyére melyik lába kerül a választott panelnek. */
export function labCsere(modulLabak: ModulLab[], bekotes: Par["bekotes"]): Map<number, Gpio> {
  const csere = new Map<number, Gpio>();
  for (const l of modulLabak) {
    if (l.gpio_devkit === null) continue;
    const b = bekotes.find((x) => x.modul === l.nev);
    if (b?.gpio == null) throw new Error(`Nincs láb ehhez: ${l.nev}`);
    csere.set(l.gpio_devkit, b.gpio);
  }
  return csere;
}

/** A példa darabjai; `lab` jelöli a cserélt lábszámot. Egy menetben cserél, így a számok nem keverednek. */
export function yamlDarabok(yaml: string, csere?: Map<number, Gpio>): { szoveg: string; lab: boolean }[] {
  return yaml.trimEnd().split(/(GPIO\d+)/).filter(Boolean).map((d) => {
    const m = d.match(/^GPIO(\d+)$/);
    if (!m) return { szoveg: d, lab: false };
    if (!csere) return { szoveg: d, lab: true };
    const uj = csere.get(Number(m[1]));
    if (uj === undefined) throw new Error(`${d} nincs a bekötésben`);
    return { szoveg: gpioNev(uj), lab: true };
  });
}

export const yamlSzoveg = (yaml: string, csere?: Map<number, Gpio>) => yamlDarabok(yaml, csere).map((d) => d.szoveg).join("") + "\n";
