import type { FotoAdat } from "@/lib/tipusok";

export function FotoForras({ foto, rovid }: { foto: FotoAdat; rovid?: boolean }) {
  const { url, ki, licenc } = foto.forras;
  return (
    <p className="forras">
      Fotó: <a href={url} rel="noopener">{ki}</a>
      {(!rovid || !licenc.startsWith("gyártói")) && `, ${licenc}`}
    </p>
  );
}

/** Egységes keretű fotó, alatta a forrásával. */
export function Foto({ foto, sizes, elso, rovid, forras = true, className = "" }: { foto: FotoAdat; sizes: string; elso?: boolean; rovid?: boolean; forras?: boolean; className?: string }) {
  return (
    <figure className={className}>
      <div className={`keret ${foto.kitolt ? "kitolt" : ""}`} style={{ background: foto.hatter }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto.src} srcSet={foto.srcSet} sizes={sizes} width={foto.szelesseg} height={foto.magassag} alt={foto.felirat} loading={elso ? "eager" : "lazy"} fetchPriority={elso ? "high" : "auto"} decoding="async" />
      </div>
      {forras && <figcaption><FotoForras foto={foto} rovid={rovid} /></figcaption>}
    </figure>
  );
}
