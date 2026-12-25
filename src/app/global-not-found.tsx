import type { Metadata } from "next";
import { SZ } from "@/lib/szovegek";
import { temaSzkript } from "@/lib/tema";
import { NYELVEK, ut } from "@/lib/ut";
import "./globals.css";

export const metadata: Metadata = { title: "404 | ESP32 HowTo" };
const SZOVEG = { hu: ["Ilyen oldal nincs.", "Kezdd a kezdőlapon", "vagy a listákban"], en: ["This page doesn't exist.", "Start on the home page", "or in the lists"] } as const;

/** Egyetlen hibaoldal van, a címből nem derül ki a nyelv: mindkettőn kiírja. */
export default function NincsIlyen() {
  return (
    <html lang="hu" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: temaSzkript }} /></head>
      <body className="font-sans">
        <main className="mx-auto grid max-w-3xl gap-10 px-4 py-20">
          {NYELVEK.map((ny) => (
            <section key={ny} lang={ny}>
              <h1 className="text-3xl font-bold">{SZOVEG[ny][0]}</h1>
              <p className="mt-3"><a href={ut(ny, "/")} className="link">{SZOVEG[ny][1]}</a>, {SZOVEG[ny][2]}: {(["panelek", "kijelzok", "erzekelok"] as const).map((l, i) => <span key={l}>{i > 0 && ", "}<a href={ut(ny, `/${l}`)} className="link">{SZ[ny][l]}</a></span>)}.</p>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
