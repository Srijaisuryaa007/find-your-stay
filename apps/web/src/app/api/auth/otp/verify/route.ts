import { NextResponse } from "next/server";
import { z } from "zod";
import { db, eq, users } from "@stayfinder/db";
import { UserRoleSchema } from "@stayfinder/validators";
import { normalizeIndianPhone, signSessionToken, verifyOtpCode } from "@/server/auth-session";
import { upsertUserByPhone } from "@/server/listings-service";

const VerifySchema = z.object({
  phone: z.string().regex(/^(\+91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  code: z.string().length(6, "Enter 6-digit OTP"),
  role: UserRoleSchema.default("seeker"),
  mode: z.enum(["signin", "signup"]).default("signup"),
  name: z.string().trim().min(2).max(80).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid OTP request" },
        { status: 400 },
      );
    }

    const check = verifyOtpCode(parsed.data.phone, parsed.data.code);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 401 });
    }

    if (parsed.data.mode === "signin") {
      const cleanPhone = normalizeIndianPhone(parsed.data.phone);
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.phone, cleanPhone))
        .limit(1);
      if (!existing[0]) {
        return NextResponse.json(
          { error: "Account not found. Please sign up first." },
          { status: 404 },
        );
      }
    }

    const user = await upsertUserByPhone({
      phone: parsed.data.phone,
      role: parsed.data.role,
      name: parsed.data.name,
    });

    const token = signSessionToken({
      id: user.id,
      phone: user.phone ?? parsed.data.phone,
      role: user.role,
    });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name ?? "User",
        role: user.role,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to verify OTP" }, { status: 500 });
  }
}
