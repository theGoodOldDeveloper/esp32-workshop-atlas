/** Minden oldal a /hu alatt él. A kódban és a keresőindexben az utak e nélkül szerepelnek. */
export const NYELV = "/hu";
export const ut = (u: string) => (u === "/" ? NYELV : NYELV + u);
