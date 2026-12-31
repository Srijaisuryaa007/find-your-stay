import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySessionToken } from "@/server/auth-session";
import { bumpListingsCacheVersion } from "@/server/cache";
import { createReport, getListingById, getReports } from "@/server/listings-service";
import { createReportAndAutoModerate } from "@/server/marketplace-service";

const ReportSchema = z.object({
  propertyId: z.string().uuid(),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(500).optional(),
});

export async function GET() {
  const reports = await getReports();
  return NextResponse.json({ reports });
}

export async function POST(req: Request) {
  try {
    const session = verifySessionToken(req);
    const body = await req.json();
    const parsed = ReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid report payload" }, { status: 400 });
    }
    const listing = await getListingById(parsed.data.propertyId);
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (session) {
      const mod = await createReportAndAutoModerate({
        reporterId: session.id,
        propertyId: listing.id,
        reason: parsed.data.reason,
        details: parsed.data.details,
      });
      if (mod.autoHidden) {
        await bumpListingsCacheVersion();
      }
      return NextResponse.json(mod, { status: 201 });
    }
    const report = await createReport({
      propertyId: listing.id,
      reason: parsed.data.reason,
      details: parsed.data.details,
    });
    return NextResponse.json({ report }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit report" }, { status: 400 });
  }
}
