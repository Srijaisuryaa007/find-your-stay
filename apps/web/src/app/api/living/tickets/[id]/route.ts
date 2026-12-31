import { NextResponse } from "next/server";
import { z } from "zod";
import { complaintTickets, db, eq, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const UpdateTicketSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved"]),
  ownerNote: z.string().trim().max(400).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const rows = await db
    .select({ ticket: complaintTickets, ownerId: properties.ownerId })
    .from(complaintTickets)
    .innerJoin(properties, eq(complaintTickets.propertyId, properties.id))
    .where(eq(complaintTickets.id, id))
    .limit(1);

  if (!rows[0]) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  if (session.role !== "admin" && rows[0].ownerId !== session.id) {
    return NextResponse.json({ error: "Only the property owner can update ticket status" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = UpdateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ticket update" }, { status: 400 });
  }

  const [updated] = await db
    .update(complaintTickets)
    .set({
      status: parsed.data.status,
      ...(parsed.data.ownerNote !== undefined ? { ownerNote: parsed.data.ownerNote } : {}),
      updatedAt: new Date(),
    })
    .where(eq(complaintTickets.id, id))
    .returning();

  return NextResponse.json({ ticket: updated });
}
