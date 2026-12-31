import { db, sql } from "@stayfinder/db";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
let tableReady = false;

async function ensurePushTable() {
  if (tableReady) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS public.expo_push_tokens (
      user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      token text NOT NULL,
      platform text DEFAULT 'unknown',
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, token)
    )
  `);
  tableReady = true;
}

export async function registerUserPushToken(
  userId: string,
  token: string,
  platform = "unknown",
) {
  await ensurePushTable();
  await db.execute(sql`
    INSERT INTO public.expo_push_tokens (user_id, token, platform, updated_at)
    VALUES (${userId}, ${token}, ${platform}, now())
    ON CONFLICT (user_id, token)
    DO UPDATE SET platform = EXCLUDED.platform, updated_at = now()
  `);
}

export async function notifyUserPush(params: {
  userId: string | null | undefined;
  title: string;
  body: string;
  data?: Record<string, string>;
}) {
  if (!params.userId) return;
  try {
    await ensurePushTable();
    const rows = (await db.execute(sql`
      SELECT token FROM public.expo_push_tokens WHERE user_id = ${params.userId}
    `)) as Array<{ token?: string }>;

    const tokens = rows
      .map((r) => r.token)
      .filter((t): t is string => Boolean(t && t.startsWith("ExponentPushToken[")));

    if (tokens.length === 0) return;

    const messages = tokens.map((to) => ({
      to,
      sound: "default",
      title: params.title,
      body: params.body.slice(0, 160),
      data: params.data ?? {},
    }));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      await fetch(EXPO_PUSH_URL, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(messages),
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    // Push notifications are best-effort and must never break API mutations
    console.warn("Expo push skipped:", err instanceof Error ? err.message : String(err));
  }
}
