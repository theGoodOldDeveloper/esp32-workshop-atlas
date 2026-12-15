import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

/**
 * Development-only helper for "#page=N" source checks. Serves the publication PDF from a local folder
 * that is outside the app (never public/, never in the build output, never cached by the service worker).
 * Disabled in production unless ENABLE_LOCAL_PDF=1 is set explicitly.
 */
const FILES = { en: "ESP32-HA-EN.pdf", hu: "ESP32-HA.pdf" } as const;

export async function GET(_req: Request, { params }: { params: Promise<{ lang: string }> }) {
  const enabled = process.env.NODE_ENV === "development" || process.env.ENABLE_LOCAL_PDF === "1";
  const { lang } = await params;
  if (!enabled || (lang !== "en" && lang !== "hu")) return new Response("Not found", { status: 404 });
  const dir = process.env.LOCAL_PDF_DIR || path.resolve(/* turbopackIgnore: true */ process.cwd(), "..");
  try {
    const buf = await readFile(path.join(dir, FILES[lang]));
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  } catch {
    return new Response("PDF not found in LOCAL_PDF_DIR", { status: 404 });
  }
}
