import { NextResponse } from "next/server";
import { and, auditLogs, db, eq, inArray, lte, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";
import { bumpListingsCacheVersion } from "@/server/cache";

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const session = isCron ? null : verifySessionToken(req);

  if (!isCron && session?.role !== "admin") {
    return NextResponse.json({ error: "Admin or cron secret required" }, { status: 403 });
  }

  const cutoff = new Date(Date.now() - FOURTEEN_DAYS_MS);
  const stale = await db
    .update(properties)
    .set({
      status: "paused",
      autoPausedReason: "No availability confirmation for 14 days",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(properties.isDeleted, false),
        inArray(properties.status, ["vacant", "live"]),
        lte(properties.lastConfirmedAt, cutoff),
      ),
    )
    .returning({ id: properties.id });

  if (stale.length > 0) {
    await db.insert(auditLogs).values({
      actorId: session?.id ?? null,
      action: "cron.auto_paused_stale_listings",
      targetType: "property",
      targetId: "batch",
      metadata: { count: stale.length, ids: stale.map((s) => s.id) },
    });
    await bumpListingsCacheVersion();
  }

  return NextResponse.json({ ok: true, pausedCount: stale.length });
}
