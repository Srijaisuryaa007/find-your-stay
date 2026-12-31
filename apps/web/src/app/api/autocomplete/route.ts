import { NextResponse } from "next/server";
import { getAutocompleteSuggestions } from "@/server/listings-service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";
  const suggestions = await getAutocompleteSuggestions(q);
  return NextResponse.json({ suggestions });
}
