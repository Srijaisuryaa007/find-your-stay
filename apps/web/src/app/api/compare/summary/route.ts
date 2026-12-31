import { NextResponse } from "next/server";
import { z } from "zod";
import { db, inArray, properties } from "@stayfinder/db";

const CompareSchema = z.object({
  ids: z.array(z.string().uuid()).min(2).max(3),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = CompareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Select 2 or 3 listings to compare" }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(properties)
    .where(inArray(properties.id, parsed.data.ids));

  if (rows.length < 2) {
    return NextResponse.json({ error: "Not enough valid listings found" }, { status: 404 });
  }

  const lowestRent = [...rows].sort((a, b) => a.rent - b.rent)[0]!;
  const lowestDeposit = [...rows].sort((a, b) => a.deposit - b.deposit)[0]!;
  const bestAmenities = [...rows].sort((a, b) => {
    const score = (p: typeof a) =>
      Number(p.foodIncluded) +
      Number(p.ac) +
      Number(p.wifi) +
      Number(p.attachedBathroom) +
      Number(p.parking);
    return score(b) - score(a);
  })[0]!;

  const summary =
    `Lowest rent is ${lowestRent.title} (INR ${lowestRent.rent.toLocaleString("en-IN")}/mo). ` +
    `Lowest upfront deposit is ${lowestDeposit.title} (INR ${lowestDeposit.deposit.toLocaleString("en-IN")}). ` +
    `Best amenities bundle is ${bestAmenities.title}.`;

  return NextResponse.json({
    summary,
    lowestRentId: lowestRent.id,
    lowestDepositId: lowestDeposit.id,
    bestAmenitiesId: bestAmenities.id,
  });
}
