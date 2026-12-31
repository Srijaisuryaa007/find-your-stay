import { NextResponse } from "next/server";
import { z } from "zod";
import { db, eq, users } from "@stayfinder/db";
import { UserRoleSchema } from "@stayfinder/validators";
import {
  hashPassword,
  normalizeIndianPhone,
  signSessionToken,
  verifyPassword,
} from "@/server/auth-session";
import { checkRateLimit } from "@/server/rate-limit";

const PasswordAuthSchema = z.object({
  mode: z.enum(["signin", "signup"]),
  identifier: z.string().trim().min(3, "Enter your email or mobile number").max(120),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  name: z.string().trim().min(2, "Enter your full name").max(80).optional(),
  role: UserRoleSchema.default("seeker"),
});

function parseIdentifier(raw: string): { kind: "email" | "phone"; value: string } | null {
  const trimmed = raw.trim();
  if (trimmed.includes("@")) {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    return emailOk ? { kind: "email", value: trimmed.toLowerCase() } : null;
  }
  const phoneOk = /^(\+91|0)?[6-9]\d{9}$/.test(trimmed.replace(/\s+/g, ""));
  return phoneOk ? { kind: "phone", value: normalizeIndianPhone(trimmed) } : null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = PasswordAuthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 },
      );
    }

    const idInfo = parseIdentifier(parsed.data.identifier);
    if (!idInfo) {
      return NextResponse.json(
        { error: "Enter a valid email address or 10-digit Indian mobile number" },
        { status: 400 },
      );
    }

    const rate = await checkRateLimit(`pwd:${idInfo.value}`, 15, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a few minutes." },
        { status: 429 },
      );
    }

    const existingRows = await db
      .select()
      .from(users)
      .where(
        idInfo.kind === "email"
          ? eq(users.email, idInfo.value)
          : eq(users.phone, idInfo.value),
      )
      .limit(1);

    const existing = existingRows[0];

    if (parsed.data.mode === "signup") {
      if (existing?.passwordHash) {
        return NextResponse.json(
          { error: "An account already exists with this email or phone. Please sign in." },
          { status: 409 },
        );
      }

      const passwordHash = hashPassword(parsed.data.password);
      const displayName =
        parsed.data.name ??
        (idInfo.kind === "email"
          ? idInfo.value.split("@")[0]
          : parsed.data.role === "owner"
            ? "Room Publisher"
            : "Stay Finder");

      const savedUser = existing
        ? (
            await db
              .update(users)
              .set({
                passwordHash,
                role: parsed.data.role,
                name: parsed.data.name ?? existing.name ?? displayName,
                updatedAt: new Date(),
              })
              .where(eq(users.id, existing.id))
              .returning()
          )[0]!
        : (
            await db
              .insert(users)
              .values({
                email: idInfo.kind === "email" ? idInfo.value : null,
                phone: idInfo.kind === "phone" ? idInfo.value : null,
                passwordHash,
                role: parsed.data.role,
                name: displayName,
              })
              .returning()
          )[0]!;

      const token = signSessionToken({
        id: savedUser.id,
        phone: savedUser.phone ?? "",
        email: savedUser.email,
        role: savedUser.role,
      });

      return NextResponse.json(
        {
          token,
          user: {
            id: savedUser.id,
            phone: savedUser.phone ?? "",
            email: savedUser.email,
            name: savedUser.name ?? displayName ?? "User",
            role: savedUser.role,
          },
        },
        { status: 201 },
      );
    }

    // mode === "signin"
    if (!existing) {
      return NextResponse.json(
        { error: "Account not found. Please sign up first." },
        { status: 404 },
      );
    }

    if (!existing.passwordHash) {
      return NextResponse.json(
        { error: "This account uses Phone OTP or Google. Please sign in with OTP/Google or Sign Up to set a password." },
        { status: 401 },
      );
    }

    if (!verifyPassword(parsed.data.password, existing.passwordHash)) {
      return NextResponse.json(
        { error: "Incorrect email/phone or password." },
        { status: 401 },
      );
    }

    if (existing.role !== parsed.data.role) {
      await db
        .update(users)
        .set({ role: parsed.data.role, updatedAt: new Date() })
        .where(eq(users.id, existing.id));
    }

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
        name: existing.name ?? "User",
        role: parsed.data.role,
      },
    });
  } catch {
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
