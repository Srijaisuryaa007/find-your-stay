import { NextResponse } from "next/server";
import { z } from "zod";
import { issueOtp } from "@/server/auth-session";
import { checkRateLimit } from "@/server/rate-limit";

const OtpRequestSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^(\+91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = OtpRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid phone number" },
        { status: 400 },
      );
    }

    const rate = await checkRateLimit(`otp:${parsed.data.phone}`, 5, 3600);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again later." },
        { status: 429 },
      );
    }

    const { code, expiresInSeconds } = issueOtp(parsed.data.phone);

    return NextResponse.json({
      ok: true,
      expiresInSeconds,
      devCode: process.env.OTP_PROVIDER !== "production" ? code : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
