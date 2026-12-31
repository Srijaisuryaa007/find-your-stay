import { NextResponse } from "next/server";
import { auditLogs, db, eq, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";
import { bumpListingsCacheVersion } from "@/server/cache";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const rows = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  const existing = rows[0];
  if (!existing || existing.isDeleted) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (existing.ownerId !== session.id && session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized to confirm this listing" }, { status: 403 });
  }

  const now = new Date();
  const nextStatus =
    existing.status === "paused" && existing.autoPausedReason ? "live" : existing.status;

  await db
    .update(properties)
    .set({
      lastConfirmedAt: now,
      autoPausedReason: null,
      status: nextStatus,
      updatedAt: now,
    })
    .where(eq(properties.id, id));

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: "listing.availability_confirmed",
    targetType: "property",
    targetId: id,
    metadata: { status: nextStatus, confirmedAt: now.toISOString() },
  });

  await bumpListingsCacheVersion();
  return NextResponse.json({ ok: true, lastConfirmedAt: now.toISOString(), status: nextStatus });
}
