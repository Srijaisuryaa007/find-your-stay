import { NextResponse } from "next/server";
import { z } from "zod";
import {
  FurnishingSchema,
  GenderPrefSchema,
  PropertyTypeSchema,
  SearchFiltersSchema,
  SharingTypeSchema,
} from "@stayfinder/validators";
import { verifySessionToken } from "@/server/auth-session";
import { addListing, maskPhoneNumber, searchListings } from "@/server/listings-service";
import { bumpListingsCacheVersion, getCachedJson } from "@/server/cache";
import { checkRateLimit } from "@/server/rate-limit";
import { enqueueJob } from "@/server/queues";
import { findDuplicatePhotoListing, hashImageReferences } from "@/server/photo-dedupe";

const CreateListingSchema = z.object({
  ownerPhone: z.string().trim().optional(),
  ownerName: z.string().trim().min(2).default("Property Owner"),
  ownerType: z.string().trim().default("owner"),
  title: z.string().trim().min(6).max(120),
  description: z.string().trim().min(15).max(2000),
  type: PropertyTypeSchema,
  rent: z.coerce.number().int().min(1000).max(200000),
  deposit: z.coerce.number().int().min(0).max(500000),
  genderPref: GenderPrefSchema.default("any"),
  sharing: SharingTypeSchema.default("double"),
  furnishing: FurnishingSchema.default("semi_furnished"),
  city: z.string().trim().min(2),
  area: z.string().trim().min(2),
  address: z.string().trim().min(5),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  foodIncluded: z.boolean().default(false),
  ac: z.boolean().default(false),
  wifi: z.boolean().default(true),
  attachedBathroom: z.boolean().default(false),
  parking: z.boolean().default(false),
  studentFriendly: z.boolean().default(true),
  professionalFriendly: z.boolean().default(true),
  availableFrom: z.string().default(() => new Date().toISOString().slice(0, 10)),
  houseRules: z.array(z.string().trim().min(2).max(120)).max(12).optional(),
  contactPrivacy: z.enum(["public", "on_request", "on_approval"]).optional(),
  totalBeds: z.coerce.number().int().min(1).max(20).optional(),
  images: z.array(z.string().min(1)).min(1).max(10),
});

export async function GET(req: Request) {
  const rate = await checkRateLimit("search:global", 120, 60);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const raw: Record<string, string> = {};
  searchParams.forEach((v, k) => {
    if (v !== "") raw[k] = v;
  });

  const parsed = SearchFiltersSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid filter parameters", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const cacheKey = JSON.stringify(parsed.data);
  const result = await getCachedJson("listings", cacheKey, 15, () =>
    searchListings(parsed.data),
  );
  const safeResult = {
    ...result,
    items: result.items.map((item) => ({
      ...item,
      ownerPhone: maskPhoneNumber(item.ownerPhone),
      contactUnlocked: false,
    })),
  };
  return NextResponse.json(safeResult, {
    headers: {
      "Cache-Control": parsed.data.ownerId
        ? "private, no-store"
        : "public, s-maxage=15, stale-while-revalidate=60",
    },
  });
}

export async function POST(req: Request) {
  try {
    const session = verifySessionToken(req);
    if (!session) {
      return NextResponse.json({ error: "Please sign in to publish a room" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateListingSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const msg = firstIssue
        ? `${firstIssue.path.join(".") || "field"}: ${firstIssue.message}`
        : "Invalid listing payload";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const defaultCoords =
      parsed.data.city.toLowerCase() === "chennai"
        ? { lat: 12.989, lng: 80.233 }
        : parsed.data.city.toLowerCase() === "bengaluru"
          ? { lat: 12.935, lng: 77.624 }
          : { lat: 18.591, lng: 73.738 };

    const resolvedOwnerPhone =
      session.phone && session.phone.trim().length >= 10
        ? session.phone.trim()
        : parsed.data.ownerPhone && parsed.data.ownerPhone.length >= 10
          ? parsed.data.ownerPhone
          : "+919840000000";

    const photoHashes = hashImageReferences(parsed.data.images);
    const duplicate = await findDuplicatePhotoListing(photoHashes);
    if (duplicate) {
      return NextResponse.json(
        {
          error: `Duplicate photo detected — already used on "${duplicate.title}". Please upload original photos.`,
        },
        { status: 409 },
      );
    }

    const created = await addListing({
      ...parsed.data,
      ownerId: session.id,
      ownerPhone: resolvedOwnerPhone,
      ownerType:
        parsed.data.ownerType === "broker" || parsed.data.ownerType === "pg_manager"
          ? parsed.data.ownerType
          : "owner",
      lat: parsed.data.lat ?? defaultCoords.lat,
      lng: parsed.data.lng ?? defaultCoords.lng,
    });

    await bumpListingsCacheVersion();
    await enqueueJob({ type: "index_property", propertyId: created.id });

    return NextResponse.json({ listing: created }, { status: 201 });
  } catch (err) {
    console.error("Create listing error:", err);
    return NextResponse.json({ error: "Failed to create listing" }, { status: 500 });
  }
}
