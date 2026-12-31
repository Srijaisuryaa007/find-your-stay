import { NextResponse } from "next/server";
import { collegesAndCompanies, db, eq, ilike, properties } from "@stayfinder/db";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const hubQuery = searchParams.get("hub")?.trim() ?? "";

  const propRows = await db
    .select({
      id: properties.id,
      city: properties.city,
      lat: properties.lat,
      lng: properties.lng,
    })
    .from(properties)
    .where(eq(properties.id, id))
    .limit(1);

  const prop = propRows[0];
  if (!prop) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const hubRows = await db
    .select({
      name: collegesAndCompanies.name,
      kind: collegesAndCompanies.kind,
      city: collegesAndCompanies.city,
      lat: collegesAndCompanies.lat,
      lng: collegesAndCompanies.lng,
    })
    .from(collegesAndCompanies)
    .where(
      hubQuery
        ? ilike(collegesAndCompanies.name, `%${hubQuery}%`)
        : ilike(collegesAndCompanies.city, prop.city),
    )
    .limit(3);

  const estimates = hubRows
    .map((hub) => {
      const km = haversineKm(prop.lat, prop.lng, hub.lat, hub.lng);
      const roadKm = km * 1.25;
      return {
        hubName: hub.name,
        hubKind: hub.kind,
        distanceKm: Number(roadKm.toFixed(1)),
        walkMin: Math.max(3, Math.round((roadKm / 4.8) * 60)),
        bikeMin: Math.max(2, Math.round((roadKm / 24) * 60)),
        cabMin: Math.max(4, Math.round((roadKm / 19) * 60)),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return NextResponse.json({ estimates });
}
