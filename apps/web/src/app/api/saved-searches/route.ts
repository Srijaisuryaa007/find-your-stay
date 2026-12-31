import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySessionToken } from "@/server/auth-session";
import {
  createSavedSearch,
  deleteSavedSearch,
  listSavedSearchesWithMatches,
} from "@/server/marketplace-service";

const SavedSearchSchema = z.object({
  city: z.string().trim().max(60).optional(),
  type: z.string().trim().max(40).optional(),
  maxRent: z.coerce.number().int().min(1000).max(200000).optional(),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const searches = await listSavedSearchesWithMatches(session.id);
  return NextResponse.json({ searches });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Sign in to save search alerts" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = SavedSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid search filter" }, { status: 400 });
  }
  const created = await createSavedSearch({
    userId: session.id,
    city: parsed.data.city,
    type: parsed.data.type,
    maxRent: parsed.data.maxRent,
  });
  return NextResponse.json({ search: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  await deleteSavedSearch(session.id, id);
  return NextResponse.json({ ok: true });
}
