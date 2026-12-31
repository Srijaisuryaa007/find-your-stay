import { NextResponse } from "next/server";
import { z } from "zod";
import { db, eq, properties } from "@stayfinder/db";
import { PropertyStatusSchema } from "@stayfinder/validators";
import { verifySessionToken } from "@/server/auth-session";
import { getListingById, maskPhoneNumber, updateListingStatus } from "@/server/listings-service";
import { isContactUnlockedForUser } from "@/server/marketplace-service";
import { bumpListingsCacheVersion, getCachedJson } from "@/server/cache";

const PatchSchema = z.object({
  status: PropertyStatusSchema.optional(),
  verified: z.boolean().optional(),
  availableBeds: z.coerce.number().int().min(0).max(20).optional(),
  totalBeds: z.coerce.number().int().min(1).max(20).optional(),
  contactPrivacy: z.enum(["public", "on_request", "on_approval"]).optional(),
  title: z.string().trim().min(6).max(120).optional(),
  description: z.string().trim().min(15).max(2000).optional(),
  rent: z.coerce.number().int().min(1000).max(200000).optional(),
  deposit: z.coerce.number().int().min(0).max(500000).optional(),
  houseRules: z.array(z.string().trim().min(2).max(120)).max(12).optional(),
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
  }
  const item = await getCachedJson("listing", id, 15, () => getListingById(id));
  if (!item) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  const session = verifySessionToken(req);
  const privacy = item.contactPrivacy ?? "public";
  const unlocked = await isContactUnlockedForUser(item.id, item.ownerId, privacy, session);
  return NextResponse.json(
    {
      listing: {
        ...item,
        ownerPhone: unlocked ? item.ownerPhone : maskPhoneNumber(item.ownerPhone),
        contactUnlocked: unlocked,
      },
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
  }
  const existing = await getListingById(id);
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (existing.ownerId !== session.id && session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized to modify this listing" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }
  const updated = await updateListingStatus(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  await bumpListingsCacheVersion();
  return NextResponse.json({ listing: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
  }
  const existing = await getListingById(id);
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (existing.ownerId !== session.id && session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized to delete this listing" }, { status: 403 });
  }

  await db
    .update(properties)
    .set({ isDeleted: true, status: "paused", updatedAt: new Date() })
    .where(eq(properties.id, id));

  await bumpListingsCacheVersion();
  return NextResponse.json({ ok: true, id });
}
