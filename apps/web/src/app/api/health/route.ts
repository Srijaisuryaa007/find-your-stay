import { NextResponse } from "next/server";
import { pgClient } from "@stayfinder/db";
import { getRedis } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbOk = false;
  let redisStatus = "disabled";

  try {
    await pgClient`SELECT 1`;
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const redis = getRedis();
  if (redis) {
    redisStatus = redis.status;
  }

  return NextResponse.json(
    {
      ok: dbOk,
      db: dbOk ? "up" : "down",
      redis: redisStatus,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: dbOk ? 200 : 503 },
  );
}
