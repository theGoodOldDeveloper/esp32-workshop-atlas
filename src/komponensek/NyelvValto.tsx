"use client";
import { usePathname } from "next/navigation";
import { SZ } from "@/lib/szovegek";
import { masikUt } from "@/lib/ut";

/** Ugyanennek az oldalnak a másik nyelvű párjára visz. Sima <a>, mert a két nyelv két külön oldalkeret. */
export function NyelvValto() {
  const cim = usePathname(), hu = !cim.startsWith("/en"), sz = SZ[hu ? "hu" : "en"], masik = hu ? "en" : "hu";
  return <a href={masikUt(cim)} hrefLang={masik} lang={masik} title={sz.masikNyelvCim} className="gomb-kicsi gomb-uveg"><span aria-hidden>🌐</span><span>{sz.masikNyelv}</span></a>;
}
