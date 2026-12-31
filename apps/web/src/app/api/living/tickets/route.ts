import { NextResponse } from "next/server";
import { z } from "zod";
import { complaintTickets, db, desc, eq, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const CreateTicketSchema = z.object({
  propertyId: z.string().uuid(),
  category: z.enum(["water", "wifi", "food", "electricity", "cleanliness", "other"]).default("other"),
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(8).max(1000),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rows =
    session.role === "owner"
      ? await db
          .select({ ticket: complaintTickets })
          .from(complaintTickets)
          .innerJoin(properties, eq(complaintTickets.propertyId, properties.id))
          .where(eq(properties.ownerId, session.id))
          .orderBy(desc(complaintTickets.createdAt))
          .limit(50)
      : session.role === "admin"
        ? await db
            .select({ ticket: complaintTickets })
            .from(complaintTickets)
            .orderBy(desc(complaintTickets.createdAt))
            .limit(50)
        : await db
            .select({ ticket: complaintTickets })
            .from(complaintTickets)
            .where(eq(complaintTickets.tenantId, session.id))
            .orderBy(desc(complaintTickets.createdAt))
            .limit(50);

  return NextResponse.json({ tickets: rows.map((r) => r.ticket) });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = CreateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid ticket payload" },
      { status: 400 },
    );
  }

  const [created] = await db
    .insert(complaintTickets)
    .values({
      propertyId: parsed.data.propertyId,
      tenantId: session.id,
      category: parsed.data.category,
      title: parsed.data.title,
      description: parsed.data.description,
      status: "open",
    })
    .returning();

  return NextResponse.json({ ticket: created }, { status: 201 });
}
