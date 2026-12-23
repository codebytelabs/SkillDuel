import { NextResponse } from "next/server";
import { getSqlClient } from "@skillduel/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = performance.now();
  let dbOk = false;
  let dbLatencyMs = 0;

  try {
    const dbStart = performance.now();
    const sql = getSqlClient();
    await sql`SELECT 1 AS ok`;
    dbLatencyMs = Math.round(performance.now() - dbStart);
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - start));
  return NextResponse.json(
    {
      status: dbOk ? "ok" : "degraded",
      db: dbOk ? "ok" : "error",
      dbLatencyMs,
      latencyMs,
      realtimeUrl: process.env.NEXT_PUBLIC_REALTIME_URL ?? "ws://localhost:2567",
    },
    {
      status: dbOk ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
