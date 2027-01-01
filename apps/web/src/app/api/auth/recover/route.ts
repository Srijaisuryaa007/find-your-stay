import { NextResponse } from "next/server";
import { z } from "zod";
import { auditLogs, db, eq, or, users } from "@stayfinder/db";
import { issueOtp, normalizeIndianPhone } from "@/server/auth-session";
import { checkRateLimit } from "@/server/rate-limit";

const RecoverSchema = z.object({
  identifier: z.string().trim().min(5).max(120),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = RecoverSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email or mobile number" }, { status: 400 });
  }

  const raw = parsed.data.identifier;
  const isEmail = raw.includes("@");
  const phone = isEmail ? undefined : normalizeIndianPhone(raw);

  const rateKey = `auth:recover:${isEmail ? raw.toLowerCase() : phone}`;
  const rate = await checkRateLimit(rateKey, 5, 600);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many recovery attempts" }, { status: 429 });
  }

  const matched = await db
    .select({ id: users.id, phone: users.phone, email: users.email, isDeleted: users.isDeleted })
    .from(users)
    .where(
      isEmail
        ? eq(users.email, raw.toLowerCase())
        : or(eq(users.phone, phone!), eq(users.phone, raw)),
    )
    .limit(1);

  const user = matched[0];
  if (user && !user.isDeleted) {
    await db.insert(auditLogs).values({
      actorId: user.id,
      action: "auth.recovery_requested",
      targetType: "user",
      targetId: user.id,
      metadata: { channel: isEmail ? "email" : "sms" },
    });

    if (!isEmail && user.phone) {
      const issued = issueOtp(user.phone);
      return NextResponse.json({
        ok: true,
        message: "If an account exists, recovery instructions have been sent.",
        ...(process.env.NODE_ENV !== "production" ? { devCode: issued.code } : {}),
      });
    }
  }

  return NextResponse.json({
    ok: true,
    message: "If an account exists, recovery instructions have been sent.",
  });
}
