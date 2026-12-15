import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { isLang, t } from "@/lib/i18n";
import { catalog } from "@/lib/data";
import { pageMeta, type LangParams } from "@/lib/meta";
import { Header, Footer } from "@/components/Header";
import { SwRegister } from "@/components/client/SwRegister";

export const dynamicParams = false;
export const generateStaticParams = () => [{ lang: "en" }, { lang: "hu" }];

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { ...pageMeta(lang, ""), manifest: "/manifest.webmanifest", icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" } };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f2a40" };

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang}>
      <body className="min-h-screen">
        <Header lang={lang} />
        <main id="main" className="mx-auto max-w-7xl px-3 py-5 sm:px-4 sm:py-8">
          {children}
        </main>
        <Footer lang={lang} dataVersion={catalog.meta.dataVersion} />
        <SwRegister lang={lang} dataVersion={catalog.meta.dataVersion} updateText={t(lang, "about.update")} reloadText={t(lang, "about.reload")} offlineText={t(lang, "offline.badge")} />
      </body>
    </html>
  );
}
