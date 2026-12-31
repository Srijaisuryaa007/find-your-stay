import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { and, bookings, db, eq, leads, sql } from "@stayfinder/db";
import { normalizeIndianPhone, verifySessionToken } from "@/server/auth-session";

const OrderSchema = z.object({
  propertyId: z.string().uuid(),
  seekerName: z.string().trim().min(2).max(80),
  seekerPhone: z
    .string()
    .trim()
    .regex(/^(\+91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  paymentMethod: z.enum(["UPI", "Card", "NetBanking"]).default("UPI"),
  includeDeposit: z.boolean().default(true),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

const REFUND_RULES = [
  "Full refund if cancelled within 24 hours of payment and before move-in.",
  "If the room differs materially from listing photos at move-in, raise a dispute within 24 hours for escrow hold/refund.",
  "Late payments captured after the last bed is booked are automatically flagged as refund_pending.",
  "Platform fee (INR 199 + 18% GST) is non-refundable once move-in is completed.",
];

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Please sign in to create a booking order" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = OrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid order payload" },
      { status: 400 },
    );
  }

  const idempotencyKey =
    req.headers.get("idempotency-key")?.trim() ||
    parsed.data.idempotencyKey ||
    crypto.randomUUID();

  // Return existing order if retried with the same Idempotency-Key
  const existingOrder = await db
    .select()
    .from(bookings)
    .where(eq(bookings.idempotencyKey, idempotencyKey))
    .limit(1);

  if (existingOrder[0]) {
    return NextResponse.json({
      duplicate: true,
      booking: existingOrder[0],
      refundRules: REFUND_RULES,
    });
  }

  const cleanPhone = normalizeIndianPhone(parsed.data.seekerPhone);

  const txResult = await db.transaction(async (tx) => {
    // Row lock property so two seekers cannot claim the last bed concurrently
    const locked = await tx.execute(
      sql`SELECT id, rent, deposit, status, available_beds, is_deleted FROM properties WHERE id = ${parsed.data.propertyId} FOR UPDATE`,
    );
    const prop = locked[0] as
      | {
          id: string;
          rent: number;
          deposit: number;
          status: string;
          available_beds: number;
          is_deleted: boolean;
        }
      | undefined;

    if (!prop || prop.is_deleted) {
      return { ok: false as const, status: 404, error: "Listing not found" };
    }
    if (prop.status === "occupied" || prop.status === "full" || prop.available_beds <= 0) {
      return { ok: false as const, status: 409, error: "This room is currently fully occupied." };
    }

    const approvedLeadRows = await tx
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.propertyId, prop.id),
          eq(leads.seekerPhone, cleanPhone),
          eq(leads.status, "approved"),
        ),
      )
      .limit(1);

    const approvedLead = approvedLeadRows[0];
    if (!approvedLead) {
      return {
        ok: false as const,
        status: 403,
        error: "Owner approval is required before paying. visit_scheduled alone does not unlock payment.",
      };
    }

    if (approvedLead.holdExpiresAt && Date.now() > approvedLead.holdExpiresAt.getTime()) {
      return {
        ok: false as const,
        status: 409,
        error: "Your 24-hour approval hold has expired. Ask the owner to approve again.",
      };
    }

    const rentAmount = prop.rent;
    const depositAmount = parsed.data.includeDeposit ? prop.deposit : 0;
    const platformFee = 199;
    const taxAmount = Math.round(platformFee * 0.18);
    const totalAmount = rentAmount + depositAmount + platformFee + taxAmount;
    const paymentRef = `SF-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(1000, 9999)}`;

    // Create Razorpay order in test mode if keys are configured, else deterministic stub
    let gatewayOrderId = `order_test_${crypto.randomBytes(6).toString("hex")}`;
    let gatewayMode: "razorpay_test" | "test_stub" = "test_stub";

    const rzpKey = process.env.RAZORPAY_KEY_ID;
    const rzpSecret = process.env.RAZORPAY_KEY_SECRET;
    if (rzpKey && rzpSecret) {
      const auth = Buffer.from(`${rzpKey}:${rzpSecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: totalAmount * 100, // paise
          currency: "INR",
          receipt: paymentRef,
          notes: { propertyId: prop.id, leadId: approvedLead.id },
        }),
      });
      if (!rzpRes.ok) {
        return { ok: false as const, status: 502, error: "Payment gateway order creation failed" };
      }
      const rzpData = (await rzpRes.json()) as { id: string };
      gatewayOrderId = rzpData.id;
      gatewayMode = "razorpay_test";
    }

    const [created] = await tx
      .insert(bookings)
      .values({
        propertyId: prop.id,
        leadId: approvedLead.id,
        seekerId: session.id,
        seekerName: parsed.data.seekerName,
        seekerPhone: cleanPhone,
        paymentMethod: parsed.data.paymentMethod,
        paymentRef,
        idempotencyKey,
        gatewayOrderId,
        rentAmount,
        depositAmount,
        platformFee,
        taxAmount,
        totalAmount,
        refundPolicyVersion: "2026-12-v1",
        status: "pending_payment",
      })
      .returning();

    return {
      ok: true as const,
      gatewayMode,
      booking: created!,
    };
  });

  if (!txResult.ok) {
    return NextResponse.json({ error: txResult.error }, { status: txResult.status });
  }

  return NextResponse.json(
    {
      booking: txResult.booking,
      gatewayMode: txResult.gatewayMode,
      refundRules: REFUND_RULES,
    },
    { status: 201 },
  );
}
