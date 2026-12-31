import { NextResponse } from "next/server";
import { getMarketDemand } from "@/server/listings-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city")?.trim() || undefined;
  const demand = await getMarketDemand(city);
  return NextResponse.json(demand);
}
