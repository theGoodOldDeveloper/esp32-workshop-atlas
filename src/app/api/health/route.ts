import { NextResponse } from "next/server";
import { catalog } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for Docker and the reverse proxy. */
export function GET() {
  return NextResponse.json(
    { status: "ok", dataVersion: catalog.meta.dataVersion, modules: catalog.meta.counts.modules, time: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
