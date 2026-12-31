import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/server/auth-session";

const BUCKET = "room-photos";

export async function POST(req: Request) {
  try {
    const session = verifySessionToken(req);
    if (!session) {
      return NextResponse.json({ error: "Please sign in to upload photos" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = Buffer.from(arrayBuffer);
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
    const supabaseSecret = process.env.SUPABASE_SECRET_KEY;

    if (supabaseUrl && supabaseSecret) {
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${BUCKET}/${safeName}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supabaseSecret}`,
            apikey: supabaseSecret,
            "Content-Type": file.type || "image/jpeg",
            "x-upsert": "true",
          },
          body: bytes,
        },
      );

      if (uploadRes.ok) {
        return NextResponse.json({
          url: `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${safeName}`,
        });
      }
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, safeName), bytes);

    const reqUrl = new URL(req.url);
    const origin = `${reqUrl.protocol}//${reqUrl.host}`;

    return NextResponse.json({
      url: `${origin}/uploads/${safeName}`,
    });
  } catch {
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
