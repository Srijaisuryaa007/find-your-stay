import { NextResponse } from "next/server";
import { z } from "zod";
import { eq, profiles, users, db } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const UpdateProfileSchema = z.object({
  userId: z.string().uuid(),
  name: z.string().trim().min(2).max(80).optional(),
  occupation: z.enum(["student", "working_professional", "other"]).optional(),
  collegeOrCompany: z.string().trim().max(120).optional(),
  preferredCity: z.string().trim().max(60).optional(),
  budgetMax: z.coerce.number().int().min(1000).max(200000).optional(),
  genderPref: z.enum(["boys", "girls", "any"]).optional(),
  moveInDate: z.string().trim().max(32).optional(),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? session.id;
  if (userId !== session.id && session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!userRows[0]) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const profRows = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);

  const safeUser = {
    id: userRows[0].id,
    phone: userRows[0].phone,
    email: userRows[0].email,
    name: userRows[0].name,
    image: userRows[0].image,
    role: userRows[0].role,
    roles: userRows[0].roles ?? [userRows[0].role],
  };

  return NextResponse.json({
    user: safeUser,
    profile: profRows[0] ?? null,
  });
}

export async function PATCH(req: Request) {
  try {
    const session = verifySessionToken(req);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
        { status: 400 },
      );
    }

    const {
      userId,
      name,
      occupation,
      collegeOrCompany,
      preferredCity,
      budgetMax,
      genderPref,
      moveInDate,
    } = parsed.data;
    if (userId !== session.id && session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (name) {
      await db.update(users).set({ name, updatedAt: new Date() }).where(eq(users.id, userId));
    }

    await db
      .insert(profiles)
      .values({
        userId,
        occupation: occupation ?? null,
        collegeOrCompany: collegeOrCompany ?? null,
        preferredCity: preferredCity ?? null,
        budgetMax: budgetMax ?? null,
        genderPref: genderPref ?? null,
        moveInDate: moveInDate ?? null,
        dpdpConsentAt: new Date(),
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          ...(occupation !== undefined ? { occupation } : {}),
          ...(collegeOrCompany !== undefined ? { collegeOrCompany } : {}),
          ...(preferredCity !== undefined ? { preferredCity } : {}),
          ...(budgetMax !== undefined ? { budgetMax } : {}),
          ...(genderPref !== undefined ? { genderPref } : {}),
          ...(moveInDate !== undefined ? { moveInDate } : {}),
          updatedAt: new Date(),
        },
      });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
