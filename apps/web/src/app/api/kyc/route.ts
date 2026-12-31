import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySessionToken } from "@/server/auth-session";
import { getOwnerKyc, submitOwnerKyc } from "@/server/marketplace-service";

const KycSchema = z.object({
  businessName: z.string().trim().min(2).max(100),
  ownerType: z.enum(["owner", "broker", "pg_manager"]).default("owner"),
  kycDocRef: z.string().trim().min(4, "Enter masked ID proof reference").max(120),
  propertyProofRef: z.string().trim().min(4, "Enter property proof reference").max(120).optional(),
});

export async function GET(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const kyc = await getOwnerKyc(session.id);
  return NextResponse.json({ kyc });
}

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = KycSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid KYC details" },
      { status: 400 },
    );
  }
  const kyc = await submitOwnerKyc({
    userId: session.id,
    businessName: parsed.data.businessName,
    ownerType: parsed.data.ownerType,
    kycDocRef: parsed.data.kycDocRef,
    propertyProofRef: parsed.data.propertyProofRef,
  });
  return NextResponse.json({ kyc }, { status: 201 });
}
