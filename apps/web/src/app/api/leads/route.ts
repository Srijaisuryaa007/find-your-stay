import { NextResponse } from "next/server";
import { z } from "zod";
import { CreateLeadSchema } from "@stayfinder/validators";
import { db, leadMessages } from "@stayfinder/db";
import { normalizeIndianPhone, verifySessionToken } from "@/server/auth-session";
import {
  createLead,
  DuplicateLeadError,
  getLeads,
  getListingById,
} from "@/server/listings-service";
import { checkRateLimit } from "@/server/rate-limit";
import { enqueueJob } from "@/server/queues";
import { notifyUserPush } from "@/server/push";

const LeadRequestSchema = CreateLeadSchema.extend({
  seekerName: z.string().trim().min(2).max(80).default("Interested Seeker"),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Please sign in to view visit requests" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const requestedPhone = searchParams.get("seekerPhone")?.trim() || undefined;
  const seekerPhone =
    session.role === "seeker" ? session.phone || requestedPhone : requestedPhone;
  const leads =
    session.role === "admin"
      ? await getLeads(seekerPhone)
      : session.role === "owner"
        ? await getLeads(seekerPhone, undefined, session.id)
        : await getLeads(seekerPhone, session.id);
  return NextResponse.json({ leads });
}

export async function POST(req: Request) {
  try {
    const rate = await checkRateLimit("leads:create", 20, 3600);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many visit requests" }, { status: 429 });
    }

    const body = await req.json();
    const parsed = LeadRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 },
      );
    }

    const listing = await getListingById(parsed.data.propertyId);
    if (!listing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const session = verifySessionToken(req);

    const lead = await createLead({
      propertyId: listing.id,
      seekerId: session?.id,
      seekerName: parsed.data.seekerName,
      seekerPhone: normalizeIndianPhone(parsed.data.phone),
      message: parsed.data.message,
      visitTime: parsed.data.visitTime,
    });

    await db.insert(leadMessages).values({
      leadId: lead.id,
      senderRole: "seeker",
      senderName: lead.seekerName,
      body: `${lead.message} (Preferred visit: ${lead.visitTime ?? "Flexible"})`,
    });

    await enqueueJob({
      type: "lead_created",
      propertyId: listing.id,
      propertyTitle: listing.title,
      ownerPhone: listing.ownerPhone,
      seekerName: lead.seekerName,
      seekerPhone: lead.seekerPhone,
      message: lead.message,
    });

    void notifyUserPush({
      userId: listing.ownerId,
      title: "New Visit Request",
      body: `${lead.seekerName} wants to visit ${listing.title}`,
      data: { type: "lead_created", leadId: lead.id, propertyId: listing.id },
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateLeadError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to submit visit request" }, { status: 400 });
  }
}
