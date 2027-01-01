import { NextResponse } from "next/server";

const DEFAULT_GOOGLE_CLIENT_ID =
  "648921591929-s7dvoiae3660tg1j5a7rb9unior5j15r.apps.googleusercontent.com";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const stateRaw = searchParams.get("state") ?? "";

  let redirectTo = "stayfinder://auth/callback";
  const allowedOrigin = (
    process.env.NEXT_PUBLIC_APP_URL ?? "https://find-your-stay.amplify.app"
  ).replace(/\/+$/, "");

  try {
    if (stateRaw) {
      const decoded = Buffer.from(stateRaw, "base64url").toString("utf8");
      const isAppScheme = decoded.startsWith("exp://") || decoded.startsWith("stayfinder://");
      const isOwnOrigin =
        decoded.startsWith(`${allowedOrigin}/`) || decoded === allowedOrigin;
      if (isAppScheme || isOwnOrigin) {
        redirectTo = decoded;
      }
    }
  } catch {
    // keep default redirectTo
  }

  if (error) {
    return NextResponse.redirect(`${redirectTo}#error=${encodeURIComponent(error)}`);
  }

  if (!code) {
    return NextResponse.redirect(`${redirectTo}#error=missing_code`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
  const clientSecret =
    process.env.GOOGLE_WEB_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  if (!clientSecret) {
    return NextResponse.redirect(
      `${redirectTo}#error=${encodeURIComponent("GOOGLE_CLIENT_SECRET is not configured on the server")}`,
    );
  }

  const reqUrl = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") || `${reqUrl.protocol}//${reqUrl.host}`;
  const callbackUri = `${origin}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      id_token?: string;
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.id_token) {
      const errMsg = tokenData.error_description || tokenData.error || "token_exchange_failed";
      return NextResponse.redirect(`${redirectTo}#error=${encodeURIComponent(errMsg)}`);
    }

    // Pass id_token in #access_token so existing mobile app handles it seamlessly
    return NextResponse.redirect(
      `${redirectTo}#access_token=${encodeURIComponent(tokenData.id_token)}`,
    );
  } catch {
    return NextResponse.redirect(`${redirectTo}#error=google_callback_error`);
  }
}
