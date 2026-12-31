import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { auditLogs, bookings, db, eq, leadMessages, leads, properties, sql } from "@stayfinder/db";
import { bumpListingsCacheVersion } from "@/server/cache";

function verifyRazorpaySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(signature, "hex");
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "RAZORPAY_WEBHOOK_SECRET is not configured" },
      { status: 503 },
    );
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  if (!verifyRazorpaySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          status?: string;
        };
      };
    };
  };

  const event = payload.event ?? "";
  const payment = payload.payload?.payment?.entity;
  const orderId = payment?.order_id;
  const paymentId = payment?.id;

  if (!orderId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const outcome = await db.transaction(async (tx) => {
    const bookingRows = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.gatewayOrderId, orderId))
      .limit(1);

    const booking = bookingRows[0];
    if (!booking) {
      return { status: "not_found" as const };
    }

    // Idempotency guard: never process the same webhook twice
    if (booking.webhookProcessedAt) {
      return { status: "duplicate" as const, bookingId: booking.id };
    }

    const now = new Date();

    if (event === "payment.failed") {
      await tx
        .update(bookings)
        .set({
          status: "failed",
          gatewayPaymentId: paymentId ?? null,
          webhookProcessedAt: now,
        })
        .where(eq(bookings.id, booking.id));

      return { status: "failed_recorded" as const, bookingId: booking.id };
    }

    if (event !== "payment.captured") {
      return { status: "ignored" as const };
    }

    // Lock the property row so two captured payments cannot oversell the last bed
    const locked = await tx.execute(
      sql`SELECT id, available_beds, total_beds FROM properties WHERE id = ${booking.propertyId} FOR UPDATE`,
    );
    const prop = locked[0] as
      | { id: string; available_beds: number; total_beds: number }
      | undefined;

    if (!prop || prop.available_beds <= 0) {
      // Late payment after last bed was already sold -> auto-flag for refund
      await tx
        .update(bookings)
        .set({
          status: "refund_pending",
          gatewayPaymentId: paymentId ?? null,
          refundAmount: booking.totalAmount,
          refundReason: "Late payment captured after last bed was booked",
          webhookProcessedAt: now,
        })
        .where(eq(bookings.id, booking.id));

      await tx.insert(auditLogs).values({
        action: "booking.late_payment_refund_pending",
        targetType: "booking",
        targetId: booking.id,
        metadata: { orderId, paymentId },
      });

      return { status: "refund_pending" as const, bookingId: booking.id };
    }

    const nextBeds = Math.max(0, prop.available_beds - 1);
    await tx
      .update(properties)
      .set({
        availableBeds: nextBeds,
        status: nextBeds === 0 ? "occupied" : "vacant",
        updatedAt: now,
      })
      .where(eq(properties.id, prop.id));

    await tx
      .update(bookings)
      .set({
        status: "paid",
        gatewayPaymentId: paymentId ?? null,
        webhookProcessedAt: now,
      })
      .where(eq(bookings.id, booking.id));

    if (booking.leadId) {
      await tx
        .update(leads)
        .set({ status: "booked", closedAt: now })
        .where(eq(leads.id, booking.leadId));

      await tx.insert(leadMessages).values({
        leadId: booking.leadId,
        senderRole: "system",
        senderName: "StayFinder",
        body: `Booking confirmed! Receipt ${booking.paymentRef} (INR ${booking.totalAmount.toLocaleString("en-IN")}). This ticket is now closed.`,
      });
    }

    return { status: "paid" as const, bookingId: booking.id };
  });

  if (outcome.status === "paid") {
    await bumpListingsCacheVersion();
  }

  return NextResponse.json({ ok: true, ...outcome });
}
