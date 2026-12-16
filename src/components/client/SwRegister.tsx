"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/types";

/** Registers the service worker, tells it the language of this page, and shows data updates / offline state. */
export function SwRegister({ lang, dataVersion, updateText, reloadText, offlineText }: { lang: Lang; dataVersion: string; updateText: string; reloadText: string; offlineText: string }) {
  const [update, setUpdate] = useState(false);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem("atlas.lang")) localStorage.setItem("atlas.lang", lang);
    } catch {
      /* ignore */
    }
    const on = () => setOffline(!navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).then((reg) => {
        const send = () => navigator.serviceWorker.controller?.postMessage({ type: "lang", lang: localStorage.getItem("atlas.lang") ?? lang });
        send();
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          w?.addEventListener("statechange", () => {
            if (w.state === "installed" && navigator.serviceWorker.controller) setUpdate(true);
          });
        });
      });
    }
    // data version check (works with or without the service worker)
    fetch("/data/version.json", { cache: "no-store" })
      .then((r) => r.json())
      .then((v: { dataVersion: string }) => v.dataVersion !== dataVersion && setUpdate(true))
      .catch(() => undefined);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, [lang, dataVersion]);
  return (
    <div aria-live="polite" className="no-print">
      {offline && (
        <div className="fixed bottom-3 left-3 z-40 rounded-full bg-deep-900 px-3 py-1.5 text-sm text-white shadow-lg" data-testid="offline-badge">
          ⚡ {offlineText}
        </div>
      )}
      {update && (
        <div className="fixed right-3 bottom-3 z-40 flex items-center gap-2 rounded-xl bg-surface p-3 text-sm shadow-lg ring-1 ring-slate-200">
          <span>{updateText}</span>
          <button type="button" className="btn btn-primary !min-h-8" onClick={() => window.location.reload()}>
            {reloadText}
          </button>
        </div>
      )}
    </div>
  );
}
