import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, profiles } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const ConsentSchema = z.object({
  policyVersion: z.string().trim().min(1).max(32).default("2026-12-v1"),
  acceptedTerms: z.literal(true),
  acceptedPrivacy: z.literal(true),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rows = await db
    .select({ dpdpConsentAt: profiles.dpdpConsentAt })
    .from(profiles)
    .where(eq(profiles.userId, session.id))
    .limit(1);

  return NextResponse.json({
    consented: Boolean(rows[0]?.dpdpConsentAt),
    dpdpConsentAt: rows[0]?.dpdpConsentAt?.toISOString() ?? null,
  });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = ConsentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "You must accept both Terms and Privacy Policy" },
      { status: 400 },
    );
  }

  const now = new Date();
  await db
    .insert(profiles)
    .values({
      userId: session.id,
      dpdpConsentAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { dpdpConsentAt: now, updatedAt: now },
    });

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: "privacy.consent_recorded",
    targetType: "user",
    targetId: session.id,
    metadata: {
      policyVersion: parsed.data.policyVersion,
      acceptedTerms: true,
      acceptedPrivacy: true,
      recordedAt: now.toISOString(),
    },
  });

  return NextResponse.json({ ok: true, dpdpConsentAt: now.toISOString() });
}
