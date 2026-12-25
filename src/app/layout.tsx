import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Hiv } from "@/komponensek/Hiv";
import { Kereso } from "@/komponensek/Kereso";
import "./globals.css";

const betu = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "600"], variable: "--betu", display: "swap" });
const betuCim = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], variable: "--betu-cim", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ESP32 HowTo: melyik drót hova megy", template: "%s | ESP32 HowTo" },
  description: "Képes útmutató ESP32 panelekhez, kijelzőkhöz és érzékelőkhöz, Home Assistant mellé.",
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f4f7f7" }, { media: "(prefers-color-scheme: dark)", color: "#11181b" }] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu" className={`${betu.variable} ${betuCim.variable}`}>
      <body className="font-sans">
        <a href="#tartalom" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-lap focus:p-3">Ugrás a tartalomra</a>
        <header className="csak-kepernyo border-b border-vonal bg-lap">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 py-2">
            <Hiv href="/" className="font-cim text-2xl font-semibold text-petrol">ESP32 HowTo</Hiv>
            <nav aria-label="Főmenü" className="order-3 -mx-2 flex w-full sm:order-none sm:mx-0 sm:w-auto sm:gap-2">
              {[["/panelek", "Panelek"], ["/kijelzok", "Kijelzők"], ["/erzekelok", "Érzékelők"]].map(([u, n]) => (
                <Hiv key={u} href={u!} className="px-2 py-2.5 font-semibold underline-offset-4 hover:text-petrol hover:underline sm:px-3">{n}</Hiv>
              ))}
            </nav>
            <div className="ml-auto w-44 sm:w-72"><Kereso hely="fejlec" /></div>
          </div>
        </header>
        <main id="tartalom" className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
        <footer className="csak-kepernyo border-t border-vonal text-[0.95rem] text-halk">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-2 px-4 py-6">
            <p className="max-w-prose">A klónok lábsorrendje eltérhet: bekötés előtt a panel felirata a mérvadó.</p>
            <Hiv href="/forrasok" className="link">Képek és adatok forrása</Hiv>
          </div>
        </footer>
      </body>
    </html>
  );
}
