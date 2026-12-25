"use client";
import { useEffect, useState } from "react";
import { TEMA_KULCS } from "@/lib/tema";

export function TemaValto() {
  const [tema, setTema] = useState<"dark" | "light">("dark");
  useEffect(() => { setTema(document.documentElement.dataset.theme === "light" ? "light" : "dark"); }, []);
  const kov = tema === "dark" ? "light" : "dark", nev = kov === "light" ? "Váltás világos témára" : "Váltás sötét témára";
  return (
    <button type="button" aria-label={nev} title={nev} className="gomb-kicsi gomb-uveg" onClick={() => {
      document.documentElement.dataset.theme = kov;
      try { localStorage.setItem(TEMA_KULCS, kov); } catch { /* privát mód: csak erre az oldalra szól */ }
      setTema(kov);
    }}><span aria-hidden className="text-base leading-none">{tema === "dark" ? "☀" : "☾"}</span></button>
  );
}
