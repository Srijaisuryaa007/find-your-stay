import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySessionToken } from "@/server/auth-session";
import { addVerifiedReview, getReviewsForProperty } from "@/server/marketplace-service";

const ReviewSchema = z.object({
  propertyId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Write at least 10 characters").max(500),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const propertyId = searchParams.get("propertyId");
  if (!propertyId) {
    return NextResponse.json({ error: "propertyId is required" }, { status: 400 });
  }
  const items = await getReviewsForProperty(propertyId);
  return NextResponse.json({ reviews: items });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Sign in to post a review" }, { status: 401 });
  }
  if (!session.phone) {
    return NextResponse.json(
      { error: "Add a verified phone number via visit request before reviewing." },
      { status: 400 },
    );
  }

  const body = await req.json();
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review" },
      { status: 400 },
    );
  }

  const res = await addVerifiedReview({
    propertyId: parsed.data.propertyId,
    authorId: session.id,
    authorPhone: session.phone,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
