import { NextResponse } from "next/server";
import { z } from "zod";
import { searchListings } from "@/server/listings-service";
import { getCachedJson } from "@/server/cache";
import { scoreAndRankListings } from "@/server/recommendation-engine";

const RecommendQuerySchema = z.object({
  budgetMax: z.coerce.number().int().min(1000).max(200000).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  preferredCity: z.string().trim().optional(),
  occupation: z.enum(["student", "working_professional", "other"]).optional(),
  genderPref: z.enum(["boys", "girls", "any"]).optional(),
  foodIncluded: z.coerce.boolean().optional(),
  ac: z.coerce.boolean().optional(),
  wifi: z.coerce.boolean().optional(),
  attachedBathroom: z.coerce.boolean().optional(),
  parking: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw: Record<string, string> = {};
  searchParams.forEach((v, k) => {
    if (v !== "") raw[k] = v;
  });

  const parsed = RecommendQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid recommendation parameters" }, { status: 400 });
  }

  const payload = await getCachedJson(
    "recommendations",
    JSON.stringify(parsed.data),
    15,
    async () => {
      const { items } = await searchListings({ limit: 50 });
      const recommendations = scoreAndRankListings(items, parsed.data);
      return {
        recommendations,
        totalCandidates: items.length,
      };
    },
  );

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
    },
  });
}
