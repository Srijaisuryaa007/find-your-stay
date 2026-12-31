import { NextResponse } from "next/server";
import { auditLogs, db, eq, properties, users } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const tombstone = `deleted_${session.id.slice(0, 8)}_${Date.now()}`;

  await db
    .update(users)
    .set({
      isDeleted: true,
      name: "Deleted User",
      phone: null,
      email: `${tombstone}@deleted.stayfinder.local`,
      passwordHash: null,
      image: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.id));

  await db
    .update(properties)
    .set({
      isDeleted: true,
      status: "draft",
      updatedAt: new Date(),
    })
    .where(eq(properties.ownerId, session.id));

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: "account.deleted",
    targetType: "user",
    targetId: session.id,
    metadata: { requestedAt: new Date().toISOString() },
  });

  return NextResponse.json({ ok: true, message: "Your account and personal data have been deleted." });
}
