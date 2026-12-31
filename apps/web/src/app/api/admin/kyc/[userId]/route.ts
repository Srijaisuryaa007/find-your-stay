import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, owners, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const ReviewKycSchema = z.object({
  status: z.enum(["verified", "rejected"]),
  reason: z.string().trim().max(240).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { userId } = await context.params;
  const body = await req.json();
  const parsed = ReviewKycSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid KYC decision" }, { status: 400 });
  }

  await db
    .update(owners)
    .set({
      kycStatus: parsed.data.status,
      rejectionReason: parsed.data.status === "rejected" ? parsed.data.reason ?? null : null,
      verifiedAt: parsed.data.status === "verified" ? new Date() : null,
    })
    .where(eq(owners.userId, userId));

  if (parsed.data.status === "verified") {
    await db
      .update(properties)
      .set({ verified: true, updatedAt: new Date() })
      .where(eq(properties.ownerId, userId));
  }

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: `admin.kyc_${parsed.data.status}`,
    targetType: "owner",
    targetId: userId,
    metadata: { reason: parsed.data.reason ?? null },
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
