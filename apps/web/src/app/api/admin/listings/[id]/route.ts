import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";
import { bumpListingsCacheVersion } from "@/server/cache";

const AdminListingSchema = z.object({
  status: z.enum(["vacant", "live", "paused", "full", "rejected", "pending_review"]),
  verified: z.boolean().optional(),
  reason: z.string().trim().max(240).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = AdminListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid listing review action" }, { status: 400 });
  }

  await db
    .update(properties)
    .set({
      status: parsed.data.status,
      ...(parsed.data.verified !== undefined ? { verified: parsed.data.verified } : {}),
      autoPausedReason:
        parsed.data.status === "rejected" ? parsed.data.reason ?? "Rejected by admin" : null,
      updatedAt: new Date(),
    })
    .where(eq(properties.id, id));

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: `admin.listing_${parsed.data.status}`,
    targetType: "property",
    targetId: id,
    metadata: { reason: parsed.data.reason ?? null },
  });

  await bumpListingsCacheVersion();
  return NextResponse.json({ ok: true, status: parsed.data.status });
}
