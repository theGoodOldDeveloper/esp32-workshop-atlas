"use client";
import { useRef } from "react";

/** Image that opens full-size in a dialog (keyboard: Enter to open, Esc to close). */
export function ZoomImage({ src, alt, width, height, caption, zoomLabel, closeLabel }: { src: string; alt: string; width: number; height: number; caption?: string; zoomLabel: string; closeLabel: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <figure className="my-3">
      <button type="button" className="block w-full cursor-zoom-in rounded-lg border border-slate-200 bg-surface p-1" onClick={() => ref.current?.showModal()} aria-label={`${zoomLabel}: ${alt}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="h-auto w-full rounded" />
      </button>
      {caption && <figcaption className="mt-1 text-sm text-slate-600">{caption}</figcaption>}
      <dialog ref={ref} className="m-auto max-h-[95vh] max-w-[95vw] rounded-xl p-0 backdrop:bg-deep-950/80" onClick={(e) => e.target === ref.current && ref.current?.close()}>
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-2">
          <span className="text-sm text-slate-700">{caption ?? alt}</span>
          <button type="button" className="btn !min-h-8" onClick={() => ref.current?.close()} autoFocus>
            ✕ {closeLabel}
          </button>
        </div>
        <div className="overflow-auto p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} width={width} height={height} className="h-auto max-w-none" style={{ width: Math.max(width, 900) }} />
        </div>
      </dialog>
    </figure>
  );
}
