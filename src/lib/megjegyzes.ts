// A kompatibilitas.json megjegyzése egy sor szöveg. Itt bontjuk részekre, a szöveg átírása nélkül.
export type Megjegyzes = { labak: string[]; szoveg: string };

const UJ_RESZ = /; (?=(?:GPIO\d+|A0): |kell hozzá: |a kivezetéseken nincs |helyi ébresztőszóhoz )/;

/** Az azonos szövegű lábakat egybe vonja: „GPIO20 és GPIO21: soros napló és feltöltés”. */
export function megjegyzesReszek(m: string): { figyelmeztetes: Megjegyzes[]; kell: string | null } {
  const figyelmeztetes: Megjegyzes[] = [];
  let kell: string | null = null;
  for (const resz of m.split(UJ_RESZ).filter(Boolean)) {
    const k = resz.match(/^kell hozzá: (.+)$/);
    if (k) { kell = k[1]!; continue; }
    const l = resz.match(/^(GPIO\d+|A0): (.+)$/);
    const szoveg = l ? l[2]! : resz;
    const azonos = l && figyelmeztetes.find((f) => f.labak.length > 0 && f.szoveg === szoveg);
    if (azonos) azonos.labak.push(l[1]!);
    else figyelmeztetes.push({ labak: l ? [l[1]!] : [], szoveg });
  }
  return { figyelmeztetes, kell };
}
