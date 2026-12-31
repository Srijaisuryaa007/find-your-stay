import { NextResponse } from "next/server";
import { z } from "zod";
import { db, desc, eq, properties, propertyNotices } from "@stayfinder/db";
import { verifySessionToken } from "@/server/auth-session";

const CreateNoticeSchema = z.object({
  propertyId: z.string().uuid(),
  kind: z.enum(["notice", "food_menu"]).default("notice"),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(5).max(1500),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const propertyId = searchParams.get("propertyId");
  if (!propertyId) {
    return NextResponse.json({ error: "propertyId is required" }, { status: 400 });
  }

  const notices = await db
    .select()
    .from(propertyNotices)
    .where(eq(propertyNotices.propertyId, propertyId))
    .orderBy(desc(propertyNotices.createdAt))
    .limit(30);

  return NextResponse.json({ notices });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = CreateNoticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid notice payload" },
      { status: 400 },
    );
  }

  const propRows = await db
    .select({ ownerId: properties.ownerId })
    .from(properties)
    .where(eq(properties.id, parsed.data.propertyId))
    .limit(1);

  if (!propRows[0]) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (session.role !== "admin" && propRows[0].ownerId !== session.id) {
    return NextResponse.json({ error: "Only the property owner can post notices or food menus" }, { status: 403 });
  }

  const [created] = await db
    .insert(propertyNotices)
    .values({
      propertyId: parsed.data.propertyId,
      ownerId: session.id,
      kind: parsed.data.kind,
      title: parsed.data.title,
      body: parsed.data.body,
    })
    .returning();

  return NextResponse.json({ notice: created }, { status: 201 });
}
