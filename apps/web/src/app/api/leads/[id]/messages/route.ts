import { NextResponse } from "next/server";
import { z } from "zod";
import { db, eq, leadMessages, leads, properties, users } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";
import { notifyUserPush } from "@/server/push";

const MessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(1000),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const leadRows = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  const lead = leadRows[0];
  if (!lead) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const propRows = await db
    .select({ ownerId: properties.ownerId })
    .from(properties)
    .where(eq(properties.id, lead.propertyId))
    .limit(1);
  const isOwner = propRows[0]?.ownerId === session.id;
  const isSeeker =
    lead.seekerId === session.id ||
    Boolean(session.phone && lead.seekerPhone === session.phone);
  if (session.role !== "admin" && !isOwner && !isSeeker) {
    return NextResponse.json({ error: "Forbidden: not a participant in this ticket" }, { status: 403 });
  }

  const msgs = await db
    .select()
    .from(leadMessages)
    .where(eq(leadMessages.leadId, id))
    .orderBy(leadMessages.createdAt);

  return NextResponse.json({
    leadStatus: lead.status,
    messages: msgs.map((m) => ({
      id: m.id,
      leadId: m.leadId,
      senderRole: m.senderRole,
      senderName: m.senderName,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const READ_ONLY_STATUSES = new Set(["closed", "booked", "rejected", "cancelled", "expired"]);

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const leadRows = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  const lead = leadRows[0];
  if (!lead) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const propRows = await db
    .select({ ownerId: properties.ownerId })
    .from(properties)
    .where(eq(properties.id, lead.propertyId))
    .limit(1);
  const isOwner = propRows[0]?.ownerId === session.id;
  const isSeeker =
    lead.seekerId === session.id ||
    Boolean(session.phone && lead.seekerPhone === session.phone);
  if (session.role !== "admin" && !isOwner && !isSeeker) {
    return NextResponse.json({ error: "Forbidden: not a participant in this ticket" }, { status: 403 });
  }
  const isInactive =
    lead.lastMessageAt != null && Date.now() - lead.lastMessageAt.getTime() > SEVEN_DAYS_MS;

  if (READ_ONLY_STATUSES.has(lead.status) || isInactive) {
    return NextResponse.json(
      {
        error: isInactive
          ? "This chat is read-only after 7 days of inactivity."
          : "This ticket is closed and read-only.",
      },
      { status: 409 },
    );
  }

  const body = await req.json();
  const parsed = MessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message" },
      { status: 400 },
    );
  }

  const userRows = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, session.id))
    .limit(1);

  const senderRole = session.role === "owner" || session.role === "admin" ? "owner" : "seeker";
  const senderName =
    userRows[0]?.name ?? (senderRole === "owner" ? "Room Owner" : lead.seekerName);

  const inserted = await db
    .insert(leadMessages)
    .values({
      leadId: id,
      senderId: session.id,
      senderRole,
      senderName,
      body: parsed.data.body,
    })
    .returning();

  await db
    .update(leads)
    .set({ lastMessageAt: new Date() })
    .where(eq(leads.id, id));

  const recipientId = senderRole === "owner" ? lead.seekerId : propRows[0]?.ownerId;
  void notifyUserPush({
    userId: recipientId,
    title: `New message from ${senderName}`,
    body: parsed.data.body,
    data: { type: "chat_message", leadId: id, propertyId: lead.propertyId },
  });

  const m = inserted[0]!;
  return NextResponse.json(
    {
      message: {
        id: m.id,
        leadId: m.leadId,
        senderRole: m.senderRole,
        senderName: m.senderName,
        body: m.body,
        createdAt: m.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
