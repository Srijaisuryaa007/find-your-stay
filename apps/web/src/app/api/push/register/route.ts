import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySessionToken } from "@/server/auth-session";
import { registerUserPushToken } from "@/server/push";

const RegisterPushSchema = z.object({
  token: z
    .string()
    .trim()
    .min(12)
    .refine((t) => t.startsWith("ExponentPushToken["), {
      message: "Invalid Expo push token format",
    }),
  platform: z.enum(["android", "ios", "web", "unknown"]).default("unknown"),
});

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = RegisterPushSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid push token" },
        { status: 400 },
      );
    }

    await registerUserPushToken(session.id, parsed.data.token, parsed.data.platform);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Register push token error:", err);
    return NextResponse.json({ error: "Failed to save push token" }, { status: 500 });
  }
}
