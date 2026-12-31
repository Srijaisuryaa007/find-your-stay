import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, users } from "@stayfinder/db";
import { signSessionToken, verifySessionToken } from "@/server/auth-session";

const SwitchRoleSchema = z.object({
  role: z.enum(["seeker", "owner"]),
});

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = SwitchRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const rows = await db.select().from(users).where(eq(users.id, session.id)).limit(1);
  const existing = rows[0];
  if (!existing || existing.isDeleted) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const currentRoles = Array.isArray(existing.roles) ? existing.roles : [existing.role];
  const nextRoles = currentRoles.includes(parsed.data.role)
    ? currentRoles
    : [...currentRoles, parsed.data.role];

  await db
    .update(users)
    .set({
      role: parsed.data.role,
      roles: nextRoles,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.id));

  await db.insert(auditLogs).values({
    actorId: session.id,
    action: "auth.role_switched",
    targetType: "user",
    targetId: session.id,
    metadata: { role: parsed.data.role, roles: nextRoles },
  });

  const token = signSessionToken({
    id: existing.id,
    phone: existing.phone ?? "",
    email: existing.email,
    role: parsed.data.role,
  });

  return NextResponse.json({
    token,
    user: {
      id: existing.id,
      phone: existing.phone ?? "",
      email: existing.email,
      name: existing.name ?? "StayFinder User",
      role: parsed.data.role,
      roles: nextRoles,
    },
  });
}
