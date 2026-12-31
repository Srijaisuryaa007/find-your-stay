import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, reports } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const ReviewReportSchema = z.object({
  status: z.enum(["resolved", "dismissed"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = ReviewReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report action" }, { status: 400 });
  }

  await db.update(reports).set({ status: parsed.data.status }).where(eq(reports.id, id));
  await db.insert(auditLogs).values({
    actorId: session.id,
    action: `admin.report_${parsed.data.status}`,
    targetType: "report",
    targetId: id,
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
