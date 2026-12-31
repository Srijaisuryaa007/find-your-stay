import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, leadMessages, leads, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";
import { notifyUserPush } from "@/server/push";
import { updateLeadStatus, verifyLeadVisitCode } from "@/server/listings-service";

const PatchLeadSchema = z.object({
  status: z
    .enum([
      "new",
      "contacted",
      "requested",
      "visit_scheduled",
      "visited",
      "approved",
      "booked",
      "rejected",
      "cancelled",
      "expired",
      "closed",
    ])
    .optional(),
  action: z
    .enum(["verify_visit", "propose_slot", "confirm_visit", "approve", "block"])
    .optional(),
  proposedSlot: z.string().trim().min(3).max(100).optional(),
  code: z.string().trim().length(4).optional(),
});

const CLOSING_STATUSES = new Set(["closed", "booked", "rejected", "cancelled", "expired"]);
const HOLD_24H_MS = 24 * 60 * 60 * 1000;

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = PatchLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lead update" }, { status: 400 });
  }

  const existingRows = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  const existing = existingRows[0];
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const propRows = await db
    .select({ ownerId: properties.ownerId })
    .from(properties)
    .where(eq(properties.id, existing.propertyId))
    .limit(1);
  const isPropOwner = propRows[0]?.ownerId === session.id;
  const isLeadSeeker =
    existing.seekerId === session.id ||
    Boolean(session.phone && existing.seekerPhone === session.phone);
  const isAdmin = session.role === "admin";

  if (!isAdmin && !isPropOwner && !isLeadSeeker) {
    return NextResponse.json({ error: "Forbidden: not authorized for this lead" }, { status: 403 });
  }

  const ownerOnlyAction =
    parsed.data.action === "approve" ||
    parsed.data.action === "verify_visit" ||
    parsed.data.action === "propose_slot" ||
    parsed.data.status === "approved" ||
    parsed.data.status === "rejected";
  if (ownerOnlyAction && !isAdmin && !isPropOwner) {
    return NextResponse.json({ error: "Forbidden: only the listing owner can perform this action" }, { status: 403 });
  }

  if (parsed.data.action === "verify_visit") {
    const res = await verifyLeadVisitCode(id, parsed.data.code);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ lead: res.lead });
  }

  if (parsed.data.action === "propose_slot") {
    if (!parsed.data.proposedSlot) {
      return NextResponse.json({ error: "Proposed visit slot is required" }, { status: 400 });
    }
    await db
      .update(leads)
      .set({
        proposedSlot: parsed.data.proposedSlot,
        status: "visit_scheduled",
        lastMessageAt: new Date(),
      })
      .where(eq(leads.id, id));
    await db.insert(leadMessages).values({
      leadId: id,
      senderId: session.id,
      senderRole: "system",
      senderName: "StayFinder",
      body: `Proposed visit slot: ${parsed.data.proposedSlot}. Both sides must confirm.`,
    });
    void notifyUserPush({
      userId: existing.seekerId,
      title: "Visit Time Proposed",
      body: `Owner suggested: ${parsed.data.proposedSlot}. Open chat to confirm.`,
      data: { type: "visit_slot", leadId: id, propertyId: existing.propertyId },
    });
    return NextResponse.json({ ok: true, status: "visit_scheduled", proposedSlot: parsed.data.proposedSlot });
  }

  if (parsed.data.action === "confirm_visit") {
    const now = new Date();
    const isOwner = session.role === "owner" || session.role === "admin";
    const ownerConfirmed = isOwner ? now : existing.ownerConfirmedVisitAt;
    const seekerConfirmed = isOwner ? existing.seekerConfirmedVisitAt : now;
    const bothConfirmed = Boolean(ownerConfirmed && seekerConfirmed);
    const nextStatus = bothConfirmed ? "visited" : "visit_scheduled";

    await db
      .update(leads)
      .set({
        ownerConfirmedVisitAt: ownerConfirmed ?? null,
        seekerConfirmedVisitAt: seekerConfirmed ?? null,
        visitVerifiedAt: bothConfirmed ? now : existing.visitVerifiedAt,
        status: nextStatus,
        lastMessageAt: now,
      })
      .where(eq(leads.id, id));

    await db.insert(leadMessages).values({
      leadId: id,
      senderId: session.id,
      senderRole: "system",
      senderName: "StayFinder",
      body: bothConfirmed
        ? "Both sides confirmed the visit. Owner may now approve to unlock payment."
        : `${isOwner ? "Owner" : "Seeker"} confirmed the visit. Waiting for the other side.`,
    });
    return NextResponse.json({ ok: true, status: nextStatus, bothConfirmed });
  }

  if (parsed.data.action === "approve") {
    const now = new Date();
    const holdExpiresAt = new Date(now.getTime() + HOLD_24H_MS);
    await db
      .update(leads)
      .set({
        status: "approved",
        approvedAt: now,
        holdExpiresAt,
        lastMessageAt: now,
      })
      .where(eq(leads.id, id));
    await db.insert(leadMessages).values({
      leadId: id,
      senderId: session.id,
      senderRole: "system",
      senderName: "StayFinder",
      body: "Owner approved your application! One bed is held for 24 hours. Contact details and Book & Pay are now unlocked.",
    });
    void notifyUserPush({
      userId: existing.seekerId,
      title: "Visit Approved · Payment Unlocked",
      body: "The owner approved your request! A bed is held for you for 24 hours.",
      data: { type: "lead_approved", leadId: id, propertyId: existing.propertyId },
    });
    return NextResponse.json({ ok: true, status: "approved", holdExpiresAt: holdExpiresAt.toISOString() });
  }

  if (parsed.data.action === "block") {
    const now = new Date();
    await db
      .update(leads)
      .set({
        status: "cancelled",
        blockedByUserId: session.id,
        closedAt: now,
      })
      .where(eq(leads.id, id));
    await db.insert(auditLogs).values({
      actorId: session.id,
      action: "lead.blocked",
      targetType: "lead",
      targetId: id,
    });
    return NextResponse.json({ ok: true, status: "cancelled" });
  }

  if (!parsed.data.status) {
    return NextResponse.json({ error: "Lead status is required" }, { status: 400 });
  }

  const lead = await updateLeadStatus(id, parsed.data.status);
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const now = new Date();
  if (parsed.data.status === "approved") {
    await db
      .update(leads)
      .set({ approvedAt: now, holdExpiresAt: new Date(now.getTime() + HOLD_24H_MS) })
      .where(eq(leads.id, id));
  } else if (CLOSING_STATUSES.has(parsed.data.status)) {
    await db.update(leads).set({ closedAt: now }).where(eq(leads.id, id));
  }

  if (parsed.data.status === "approved" || CLOSING_STATUSES.has(parsed.data.status)) {
    await db.insert(leadMessages).values({
      leadId: lead.id,
      senderId: session.id,
      senderRole: "system",
      senderName: "StayFinder",
      body:
        parsed.data.status === "approved"
          ? "Owner approved your application! Contact details and Book & Pay are now unlocked (24h bed hold)."
          : `This inquiry ticket is now ${parsed.data.status} and read-only.`,
    });
    void notifyUserPush({
      userId: existing.seekerId,
      title:
        parsed.data.status === "approved"
          ? "Visit Approved · Payment Unlocked"
          : "Visit Request Updated",
      body:
        parsed.data.status === "approved"
          ? "Contact details and Book & Pay are now unlocked (24h bed hold)."
          : `Your inquiry ticket is now ${parsed.data.status}.`,
      data: { type: "lead_status", leadId: lead.id, status: parsed.data.status },
    });
  }
  return NextResponse.json({ lead });
}
