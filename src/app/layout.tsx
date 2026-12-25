import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import { Fejlec, Lablec } from "@/komponensek/Fejlec";
import { temaSzkript } from "@/lib/tema";
import "./globals.css";

// Csak a lábrajzok keskeny feliratához, a szöveg a rendszer betűtípusa.
const betuRajz = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], variable: "--betu-rajz", display: "swap" });

const leiras = "Képes útmutató ESP32 panelekhez, kijelzőkhöz és érzékelőkhöz, Home Assistant mellé.";
export const metadata: Metadata = {
  metadataBase: new URL("https://esp32.thegoodolddeveloper.cloud"),
  title: { default: "ESP32 HowTo: melyik drót hova megy", template: "%s | ESP32 HowTo" },
  description: leiras,
  alternates: { canonical: "./" },
  openGraph: { type: "website", locale: "hu_HU", siteName: "ESP32 HowTo", images: [{ url: "/megosztas.png", width: 1200, height: 630, alt: "ESP32 HowTo: egy érzékelő négy dróttal egy ESP32 panelhez kötve" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0b1c2b", colorScheme: "dark light" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu" data-theme="dark" className={betuRajz.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: temaSzkript }} /></head>
      <body className="font-sans">
        <a href="#tartalom" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-lap focus:p-3">Ugrás a tartalomra</a>
        <Fejlec />
        <main id="tartalom" className="mx-auto max-w-7xl px-4 pb-16">{children}</main>
        <Lablec />
      </body>
    </html>
  );
}
