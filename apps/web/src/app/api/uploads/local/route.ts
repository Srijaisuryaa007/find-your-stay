import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/server/auth-session";

const SUPABASE_BUCKET = "room-photos";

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
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 5 MB" }, { status: 413 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = Buffer.from(arrayBuffer);
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    // Primary: AWS Amplify Gen 3 S3 Integration (passwordless IAM)
    const s3Bucket = process.env.BUCKET_NAME;
    const s3Region = process.env.BUCKET_REGION || "eu-north-1";
    if (s3Bucket) {
      const key = `listings/${safeName}`;
      const s3 = new S3Client({ region: s3Region });
      await s3.send(
        new PutObjectCommand({
          Bucket: s3Bucket,
          Key: key,
          Body: bytes,
          ContentType: file.type || "image/jpeg",
        }),
      );
      return NextResponse.json({
        url: `https://${s3Bucket}.s3.${s3Region}.amazonaws.com/${key}`,
        key,
      });
    }

    // Legacy fallback: Supabase Storage (during migration)
    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
    const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
    if (supabaseUrl && supabaseSecret) {
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${SUPABASE_BUCKET}/${safeName}`,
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
          url: `${supabaseUrl}/storage/v1/object/public/${SUPABASE_BUCKET}/${safeName}`,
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
  } catch (err) {
    console.error("Photo upload error:", err);
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
