import { NextResponse, type NextRequest } from "next/server";
import { negotiate } from "@/lib/i18n";

/**
 * Paths without a language prefix are redirected to /en/… or /hu/…:
 * saved manual choice (cookie "lang") → Accept-Language q-weights → English.
 * Query string and path are kept, so a shared link keeps its state.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/en" || pathname === "/hu" || pathname.startsWith("/en/") || pathname.startsWith("/hu/")) return NextResponse.next();
  const lang = negotiate(req.headers.get("accept-language"), req.cookies.get("lang")?.value);
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  const res = NextResponse.redirect(url, 307);
  res.headers.set("Vary", "Accept-Language, Cookie");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = {
  matcher: ["/((?!_next/|api/|data/|figures/|icons/|local-pdf/|sw\\.js|precache\\.json|manifest\\.webmanifest|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.[a-z0-9]+$).*)"],
};
