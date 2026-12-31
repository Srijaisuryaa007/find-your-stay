import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { and, bookings, db, desc, eq, leadMessages, leads, properties, sql } from "@stayfinder/db";
import { normalizeIndianPhone, verifySessionToken } from "@/server/auth-session";
import { bumpListingsCacheVersion } from "@/server/cache";

const PLATFORM_FEE_INR = 199;
const GST_RATE = 0.18;

const CreateBookingSchema = z.object({
  propertyId: z.string().uuid(),
  seekerName: z.string().trim().min(2).max(80),
  seekerPhone: z
    .string()
    .trim()
    .regex(/^(\+91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  paymentMethod: z.enum(["UPI", "Card", "NetBanking"]),
  includeDeposit: z.boolean().default(true),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rows = await db
    .select({
      booking: bookings,
      propertyTitle: properties.title,
      propertyCity: properties.city,
      propertyArea: properties.area,
    })
    .from(bookings)
    .innerJoin(properties, eq(bookings.propertyId, properties.id))
    .where(eq(bookings.seekerId, session.id))
    .orderBy(desc(bookings.createdAt))
    .limit(20);

  return NextResponse.json({
    bookings: rows.map(({ booking, propertyTitle, propertyCity, propertyArea }) => ({
      ...booking,
      propertyTitle,
      propertyCity,
      propertyArea,
      createdAt: booking.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  try {
    const session = verifySessionToken(req);
    if (!session) {
      return NextResponse.json({ error: "Please sign in to book & pay" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid booking payload" },
        { status: 400 },
      );
    }

    const cleanPhone = normalizeIndianPhone(parsed.data.seekerPhone);

    const txResult = await db.transaction(async (tx) => {
      // Row lock property so two seekers cannot book the last bed concurrently
      const locked = await tx.execute(
        sql`SELECT id, title, city, area, rent, deposit, status, available_beds, is_deleted FROM properties WHERE id = ${parsed.data.propertyId} FOR UPDATE`,
      );
      const prop = locked[0] as
        | {
            id: string;
            title: string;
            city: string;
            area: string;
            rent: number;
            deposit: number;
            status: typeof properties.$inferSelect.status;
            available_beds: number;
            is_deleted: boolean;
          }
        | undefined;

      if (!prop || prop.is_deleted) {
        return { ok: false as const, status: 404, error: "Listing not found" };
      }
      if (prop.status === "occupied" || prop.status === "full" || prop.available_beds <= 0) {
        return {
          ok: false as const,
          status: 409,
          error: "This room is currently fully occupied.",
        };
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
          error:
            "Owner confirmation is required before paying. Send a visit request and wait for the owner to approve your booking.",
        };
      }

      if (approvedLead.holdExpiresAt && approvedLead.holdExpiresAt.getTime() < Date.now()) {
        return {
          ok: false as const,
          status: 409,
          error: "Your 24-hour bed hold has expired. Please ask the owner to re-approve.",
        };
      }

      const existingBookingRows = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.leadId, approvedLead.id))
        .limit(1);
      const existingBooking = existingBookingRows[0];

      if (existingBooking?.status === "paid") {
        return {
          ok: false as const,
          status: 409,
          error: "This booking has already been paid.",
        };
      }

      const rentAmount = prop.rent;
      const depositAmount = parsed.data.includeDeposit ? prop.deposit : 0;
      const platformFee = PLATFORM_FEE_INR;
      const taxAmount = Math.round(platformFee * GST_RATE);
      const totalAmount = rentAmount + depositAmount + platformFee + taxAmount;
      const paymentRef =
        existingBooking?.paymentRef ??
        `SF-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(1000, 9999)}`;

      const inserted = existingBooking
        ? await tx
            .update(bookings)
            .set({
              seekerName: parsed.data.seekerName,
              seekerPhone: cleanPhone,
              paymentMethod: parsed.data.paymentMethod,
              rentAmount,
              depositAmount,
              platformFee,
              taxAmount,
              totalAmount,
              status: "paid",
            })
            .where(eq(bookings.id, existingBooking.id))
            .returning()
        : await tx
            .insert(bookings)
            .values({
              propertyId: prop.id,
              leadId: approvedLead.id,
              seekerId: session.id,
              seekerName: parsed.data.seekerName,
              seekerPhone: cleanPhone,
              paymentMethod: parsed.data.paymentMethod,
              paymentRef,
              rentAmount,
              depositAmount,
              platformFee,
              taxAmount,
              totalAmount,
              status: "paid",
            })
            .returning();

      const nextBeds = Math.max(0, prop.available_beds - 1);
      await tx
        .update(properties)
        .set({
          availableBeds: nextBeds,
          status: nextBeds === 0 ? "occupied" : prop.status,
          updatedAt: new Date(),
        })
        .where(eq(properties.id, prop.id));

      await tx
        .update(leads)
        .set({ status: "booked", lastMessageAt: new Date() })
        .where(eq(leads.id, approvedLead.id));

      await tx.insert(leadMessages).values({
        leadId: approvedLead.id,
        senderId: session.id,
        senderRole: "system",
        senderName: "StayFinder",
        body: `Payment of ₹${totalAmount.toLocaleString("en-IN")} (${parsed.data.paymentMethod}) confirmed. Ref: ${paymentRef}. Booking complete.`,
      });

      const row = inserted[0]!;
      return {
        ok: true as const,
        booking: {
          ...row,
          propertyTitle: prop.title,
          propertyCity: prop.city,
          propertyArea: prop.area,
          createdAt: row.createdAt.toISOString(),
        },
      };
    });

    if (!txResult.ok) {
      return NextResponse.json({ error: txResult.error }, { status: txResult.status });
    }

    await bumpListingsCacheVersion();
    return NextResponse.json({ booking: txResult.booking }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Booking failed" }, { status: 500 });
  }
}
