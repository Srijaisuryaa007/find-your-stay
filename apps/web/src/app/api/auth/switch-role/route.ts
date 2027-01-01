import { NextResponse } from "next/server";
import { verifySessionToken } from "@/server/auth-session";

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  // Accounts are permanently bound to their signup role (seeker vs owner)
  return NextResponse.json(
    {
      error:
        "Switching roles on an existing account is disabled. Sign up with a separate account for the other workspace.",
    },
    { status: 403 },
  );
}
