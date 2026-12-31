import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, bookings, db, eq } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const RefundSchema = z.object({
  amount: z.coerce.number().int().min(1).optional(),
  reason: z.string().trim().min(4).max(240),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required to issue refunds" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = RefundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid refund request" },
      { status: 400 },
    );
  }

  const rows = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  const booking = rows[0];
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.status === "refunded") {
    return NextResponse.json({ error: "Booking already refunded" }, { status: 409 });
  }

  const refundAmount = Math.min(parsed.data.amount ?? booking.totalAmount, booking.totalAmount);
  const refundRef = `RFND-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(100, 999)}`;
  const now = new Date();

  await db
    .update(bookings)
    .set({
      status: "refunded",
      refundAmount,
      refundRef,
      refundReason: parsed.data.reason,
      refundedAt: now,
    })
    .where(eq(bookings.id, id));

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: "booking.refunded",
    targetType: "booking",
    targetId: id,
    metadata: { refundRef, refundAmount, reason: parsed.data.reason },
  });

  return NextResponse.json({
    ok: true,
    refundRef,
    refundAmount,
    status: "refunded",
  });
}
