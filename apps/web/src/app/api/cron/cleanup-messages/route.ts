import { NextResponse } from "next/server";
import { and, auditLogs, db, eq, inArray, leadMessages, leads, lte } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const session = isCron ? null : verifySessionToken(req);

  if (!isCron && session?.role !== "admin") {
    return NextResponse.json({ error: "Admin or cron secret required" }, { status: 403 });
  }

  const cutoff = new Date(Date.now() - NINETY_DAYS_MS);
  const expiredLeads = await db
    .select({ id: leads.id })
    .from(leads)
    .where(
      and(
        eq(leads.hasOpenDispute, false),
        lte(leads.closedAt, cutoff),
      ),
    );

  if (expiredLeads.length === 0) {
    return NextResponse.json({ ok: true, deletedLeadCount: 0 });
  }

  const leadIds = expiredLeads.map((l) => l.id);
  await db.delete(leadMessages).where(inArray(leadMessages.leadId, leadIds));

  await db.insert(auditLogs).values({
    actorId: session?.id ?? null,
    action: "cron.lead_messages_purged_90d",
    targetType: "lead_messages",
    targetId: "batch",
    metadata: { leadCount: leadIds.length },
  });

  return NextResponse.json({ ok: true, deletedLeadCount: leadIds.length });
}
