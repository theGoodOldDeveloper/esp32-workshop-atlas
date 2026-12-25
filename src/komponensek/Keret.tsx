import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import { Fejlec, Lablec } from "./Fejlec";
import { SZ } from "@/lib/szovegek";
import { temaSzkript } from "@/lib/tema";
import type { Nyelv } from "@/lib/ut";
import "@/app/globals.css";

// Csak a lábrajzok keskeny feliratához, a szöveg a rendszer betűtípusa.
const betuRajz = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], variable: "--betu-rajz", display: "swap" });

const KEP: Record<Nyelv, string> = { hu: "/megosztas.png", en: "/share.png" };
export const alapMeta = (ny: Nyelv): Metadata => ({
  metadataBase: new URL("https://esp32.thegoodolddeveloper.cloud"),
  title: { default: SZ[ny].cim, template: "%s | ESP32 HowTo" },
  description: SZ[ny].leiras,
  openGraph: { type: "website", locale: ny === "hu" ? "hu_HU" : "en_US", siteName: "ESP32 HowTo", images: [{ url: KEP[ny], width: 1200, height: 630, alt: SZ[ny].megosztoKep }] },
  twitter: { card: "summary_large_image" },
});

export const viewport: Viewport = { themeColor: "#0b1c2b", colorScheme: "dark light" };

/** A teljes oldalkeret. Nyelvenként külön gyökér, így a html lang mindig a tartalomé. */
export const Keret = ({ ny, children }: { ny: Nyelv; children: React.ReactNode }) => (
  <html lang={ny} data-theme="dark" className={betuRajz.variable} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: temaSzkript }} /></head>
    <body className="font-sans">
      <a href="#tartalom" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-lap focus:p-3">{SZ[ny].ugras}</a>
      <Fejlec ny={ny} />
      <main id="tartalom" className="mx-auto max-w-7xl px-4 pb-16">{children}</main>
      <Lablec ny={ny} />
    </body>
  </html>
);
