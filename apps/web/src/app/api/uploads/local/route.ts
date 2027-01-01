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

    const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
    const mime = (file.type || "").toLowerCase();
    if (!ALLOWED_MIME.has(mime)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, and WebP images are allowed" },
        { status: 415 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = Buffer.from(arrayBuffer);

    // Verify real image magic bytes (blocks renamed HTML/JS/SVG/EXE payloads)
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng =
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    const isWebp =
      bytes.length >= 12 &&
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP";
    if (!isJpeg && !isPng && !isWebp) {
      return NextResponse.json(
        { error: "Uploaded file is not a valid JPG, PNG, or WebP image" },
        { status: 415 },
      );
    }

    const ext = isPng ? "png" : isWebp ? "webp" : "jpg";
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const safeMime = isPng ? "image/png" : isWebp ? "image/webp" : "image/jpeg";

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
          ContentType: safeMime,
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
