import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, desc, eq, moveOutChecklists, properties } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const CreateMoveOutSchema = z.object({
  bookingId: z.string().uuid().optional(),
  propertyId: z.string().uuid(),
  moveInPhotos: z.array(z.string().min(1)).max(12).default([]),
  agreementRef: z.string().trim().max(120).optional(),
  noticeDays: z.coerce.number().int().min(7).max(90).default(30),
});

const PatchMoveOutSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["give_notice", "add_deductions", "settle", "dispute"]),
  deductions: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(80),
        amount: z.coerce.number().int().min(0).max(200000),
      }),
    )
    .max(20)
    .optional(),
  disputeReason: z.string().trim().min(5).max(500).optional(),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rows =
    session.role === "owner"
      ? await db
          .select({ checklist: moveOutChecklists })
          .from(moveOutChecklists)
          .innerJoin(properties, eq(moveOutChecklists.propertyId, properties.id))
          .where(eq(properties.ownerId, session.id))
          .orderBy(desc(moveOutChecklists.createdAt))
          .limit(30)
      : session.role === "admin"
        ? await db
            .select({ checklist: moveOutChecklists })
            .from(moveOutChecklists)
            .orderBy(desc(moveOutChecklists.createdAt))
            .limit(30)
        : await db
            .select({ checklist: moveOutChecklists })
            .from(moveOutChecklists)
            .where(eq(moveOutChecklists.tenantId, session.id))
            .orderBy(desc(moveOutChecklists.createdAt))
            .limit(30);

  return NextResponse.json({ checklists: rows.map((r) => r.checklist) });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = CreateMoveOutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid checklist payload" }, { status: 400 });
  }

  const [created] = await db
    .insert(moveOutChecklists)
    .values({
      bookingId: parsed.data.bookingId ?? null,
      propertyId: parsed.data.propertyId,
      tenantId: session.id,
      moveInPhotos: parsed.data.moveInPhotos,
      agreementRef: parsed.data.agreementRef ?? `AGR-${Date.now().toString(36).toUpperCase()}`,
      noticeDays: parsed.data.noticeDays,
      status: "active",
    })
    .returning();

  return NextResponse.json({ checklist: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = PatchMoveOutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid move-out update" }, { status: 400 });
  }

  const rows = await db
    .select({ checklist: moveOutChecklists, ownerId: properties.ownerId })
    .from(moveOutChecklists)
    .innerJoin(properties, eq(moveOutChecklists.propertyId, properties.id))
    .where(eq(moveOutChecklists.id, parsed.data.id))
    .limit(1);

  if (!rows[0]) {
    return NextResponse.json({ error: "Checklist not found" }, { status: 404 });
  }

  const isOwner = rows[0].ownerId === session.id;
  const isTenant = rows[0].checklist.tenantId === session.id;
  if (session.role !== "admin" && !isOwner && !isTenant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const now = new Date();
  const patch: Record<string, unknown> = { updatedAt: now };

  if (parsed.data.action === "give_notice") {
    patch.status = "notice_given";
  } else if (parsed.data.action === "add_deductions") {
    if (!isOwner && session.role !== "admin") {
      return NextResponse.json({ error: "Only the owner can itemize deposit deductions" }, { status: 403 });
    }
    patch.deductions = parsed.data.deductions ?? [];
  } else if (parsed.data.action === "settle") {
    patch.status = "settled";
  } else if (parsed.data.action === "dispute") {
    patch.status = "disputed";
    patch.disputeOpen = true;
    patch.disputeReason = parsed.data.disputeReason ?? "Deposit deduction disputed by tenant";
    await db.insert(auditLogs).values({
      actorId: session.id,
      action: "moveout.dispute_opened",
      targetType: "move_out_checklist",
      targetId: parsed.data.id,
      metadata: { reason: patch.disputeReason },
    });
  }

  const [updated] = await db
    .update(moveOutChecklists)
    .set(patch)
    .where(eq(moveOutChecklists.id, parsed.data.id))
    .returning();

  return NextResponse.json({ checklist: updated });
}
