/** Size of a local SVG illustration (server only, build time). */
import fs from "node:fs";
import path from "node:path";

const cache = new Map<string, { w: number; h: number }>();
export function svgSize(publicPath: string): { w: number; h: number } {
  const hit = cache.get(publicPath);
  if (hit) return hit;
  let size = { w: 600, h: 400 };
  try {
    const head = fs.readFileSync(path.join(process.cwd(), "public", publicPath), "utf8").slice(0, 600);
    const w = head.match(/\bwidth="([\d.]+)/);
    const h = head.match(/\bheight="([\d.]+)/);
    if (w && h) size = { w: Math.round(parseFloat(w[1])), h: Math.round(parseFloat(h[1])) };
  } catch {
    /* keep default */
  }
  cache.set(publicPath, size);
  return size;
}
