// Az elkészült out/ mappa helyi kiszolgálása, az éles nginx útvonalaival. PORT=4173 npm run kiszolgal
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { createGzip } from "node:zlib";

const OUT = resolve("out"), PORT = Number(process.env.PORT ?? 4173);
const TIPUS: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon" };

createServer((k, v) => {
  const ut = normalize(decodeURIComponent(new URL(k.url!, "http://x").pathname)).replace(/^[\\/]+/, "");
  if (ut === "" || ut === ".") { v.writeHead(302, { location: /(^|,\s*)hu\b/i.test(String(k.headers["accept-language"])) ? "/hu" : "/en", vary: "Accept-Language" }).end(); return; }
  const jelolt = [ut, `${ut}.html`, join(ut, "index.html")].map((x) => join(OUT, x)).find((x) => x.startsWith(OUT) && existsSync(x) && statSync(x).isFile());
  const f = jelolt ?? join(OUT, "404.html"), e = extname(f);
  const fej: Record<string, string> = { "content-type": TIPUS[e] ?? "application/octet-stream", "cache-control": f.includes("_next") ? "public, max-age=31536000, immutable" : "public, max-age=3600" };
  const gz = /html|javascript|css|json|svg|plain/.test(fej["content-type"]!) && /gzip/.test(String(k.headers["accept-encoding"]));
  if (gz) fej["content-encoding"] = "gzip";
  v.writeHead(jelolt ? 200 : 404, fej);
  const s = createReadStream(f);
  if (gz) s.pipe(createGzip()).pipe(v); else s.pipe(v);
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
