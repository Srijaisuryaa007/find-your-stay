import { NextResponse } from "next/server";
import { z } from "zod";
import { db, eq, users } from "@stayfinder/db";
import { signSessionToken } from "@/server/auth-session";
import { upsertUserByGoogle } from "@/server/listings-service";

const PublicRoleSchema = z.enum(["seeker", "owner"]);

const GoogleVerifySchema = z.object({
  idToken: z.string().min(20).optional(),
  accessToken: z.string().min(10).optional(),
  role: PublicRoleSchema.default("seeker"),
  mode: z.enum(["signin", "signup"]).default("signup"),
});

const DEFAULT_GOOGLE_CLIENT_ID =
  "648921591929-s7dvoiae3660tg1j5a7rb9unior5j15r.apps.googleusercontent.com";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const redirectToB64 = searchParams.get("redirectToB64") ?? "";
  let redirectTo = searchParams.get("redirectTo") ?? "";
  if (!redirectTo && redirectToB64) {
    try {
      redirectTo = Buffer.from(redirectToB64, "base64url").toString("utf8");
    } catch {
      redirectTo = "";
    }
  }
  if (!redirectTo) {
    return NextResponse.json({ error: "redirectTo is required" }, { status: 400 });
  }

  // Primary: Direct Google OAuth 2.0 via our callback (no Supabase required)
  const clientId = process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
  const reqUrl = new URL(req.url);
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    `${reqUrl.protocol}//${reqUrl.host}`;
  const callbackUri = `${origin}/api/auth/google/callback`;
  const state = Buffer.from(redirectTo, "utf8").toString("base64url");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
  });

  return NextResponse.json({
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = GoogleVerifySchema.safeParse(body);
    if (!parsed.success || (!parsed.data.idToken && !parsed.data.accessToken)) {
      return NextResponse.json(
        { error: "Missing Google token" },
        { status: 400 },
      );
    }

    let email: string | undefined;
    let displayName: string | undefined;
    let avatar: string | undefined;

    // Accept either idToken or accessToken (when coming from our direct Google OAuth callback, accessToken holds the Google id_token)
    const jwtCandidate = parsed.data.idToken ?? (parsed.data.accessToken?.split(".").length === 3 ? parsed.data.accessToken : undefined);

    if (jwtCandidate) {
      const infoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(jwtCandidate)}`,
      );
      if (!infoRes.ok) {
        return NextResponse.json(
          { error: "Google ID token could not be verified" },
          { status: 401 },
        );
      }
      const tokenInfo = (await infoRes.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string;
        name?: string;
        picture?: string;
      };

      const expectedClientId = process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
      if (tokenInfo.aud !== expectedClientId) {
        return NextResponse.json(
          { error: "Google token audience mismatch" },
          { status: 401 },
        );
      }
      if (tokenInfo.email_verified !== "true" || !tokenInfo.email) {
        return NextResponse.json(
          { error: "Google account email is not verified" },
          { status: 400 },
        );
      }

      email = tokenInfo.email;
      displayName = tokenInfo.name ?? email.split("@")[0];
      avatar = tokenInfo.picture;
    } else if (parsed.data.accessToken) {
      const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
      const supabaseKey =
        process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

      if (!supabaseUrl || !supabaseKey) {
        return NextResponse.json(
          { error: "Supabase Auth is not configured on the server" },
          { status: 500 },
        );
      }

      const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${parsed.data.accessToken}`,
          apikey: supabaseKey,
        },
      });

      if (!userRes.ok) {
        return NextResponse.json(
          { error: "Google session could not be verified with Supabase" },
          { status: 401 },
        );
      }

      const supaUser = (await userRes.json()) as {
        email?: string;
        user_metadata?: {
          full_name?: string;
          name?: string;
          avatar_url?: string;
          picture?: string;
        };
      };

      email = supaUser.email;
      displayName =
        supaUser.user_metadata?.full_name ??
        supaUser.user_metadata?.name ??
        email?.split("@")[0];
      avatar =
        supaUser.user_metadata?.avatar_url ?? supaUser.user_metadata?.picture;
    }

    if (!email) {
      return NextResponse.json(
        { error: "Google account did not return a verified email" },
        { status: 400 },
      );
    }

    if (parsed.data.mode === "signin") {
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.trim().toLowerCase()))
        .limit(1);
      if (!existing[0]) {
        return NextResponse.json(
          { error: "Account not found for this Google email. Please sign up first." },
          { status: 404 },
        );
      }
    }

    const user = await upsertUserByGoogle({
      email,
      role: parsed.data.role,
      name: displayName,
      image: avatar,
    });

    const token = signSessionToken({
      id: user.id,
      phone: user.phone ?? "",
      email: user.email ?? email,
      role: user.role,
    });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        phone: user.phone ?? "",
        email: user.email ?? email,
        name: user.name ?? displayName ?? "User",
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Google sign-in error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Google sign-in failed" },
      { status: 500 },
    );
  }
}
