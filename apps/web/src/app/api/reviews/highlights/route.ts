import { NextResponse } from "next/server";
import { db, eq, reviews } from "@stayfinder/db";

const THEMES = [
  { key: "food", label: "Food & meals", regex: /food|meal|mess|breakfast|dinner|cook/i },
  { key: "wifi", label: "WiFi & work", regex: /wifi|internet|broadband|speed|wfh/i },
  { key: "cleanliness", label: "Cleanliness", regex: /clean|neat|hygien|housekeep/i },
  { key: "owner", label: "Owner responsiveness", regex: /owner|host|warden|helpful|polite|rude/i },
  { key: "safety", label: "Safety & location", regex: /safe|secure|metro|bus|walk|quiet/i },
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const propertyId = searchParams.get("propertyId");
  if (!propertyId) {
    return NextResponse.json({ error: "propertyId is required" }, { status: 400 });
  }

  const rows = await db
    .select({
      rating: reviews.rating,
      comment: reviews.comment,
      verifiedSource: reviews.verifiedSource,
    })
    .from(reviews)
    .where(eq(reviews.propertyId, propertyId));

  if (rows.length === 0) {
    return NextResponse.json({
      totalReviews: 0,
      averageRating: null,
      visitCount: 0,
      stayCount: 0,
      highlights: [],
    });
  }

  const avg = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;
  const visitCount = rows.filter((r) => r.verifiedSource === "visit").length;
  const stayCount = rows.filter((r) => r.verifiedSource === "stay").length;

  const highlights = THEMES.map((t) => {
    const matched = rows.filter((r) => t.regex.test(r.comment));
    if (matched.length === 0) return null;
    const themeAvg = matched.reduce((s, r) => s + r.rating, 0) / matched.length;
    return {
      theme: t.label,
      mentions: matched.length,
      avgRating: Number(themeAvg.toFixed(1)),
      sentiment: themeAvg >= 4 ? "positive" : themeAvg >= 3 ? "mixed" : "caution",
    };
  }).filter(Boolean);

  return NextResponse.json({
    totalReviews: rows.length,
    averageRating: Number(avg.toFixed(1)),
    visitCount,
    stayCount,
    highlights,
  });
}
