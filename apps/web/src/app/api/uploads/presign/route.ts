import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { env } from "@/env";
import { verifySessionToken } from "@/server/auth-session";

const PresignSchema = z.object({
  filename: z.string().min(1).max(120),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export async function POST(req: Request) {
  const session = verifySessionToken(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = PresignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Only JPG, PNG, and WebP image uploads are allowed" },
        { status: 400 },
      );
    }

    const key = `listings/${Date.now()}-${parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    if (env.S3_ACCESS_KEY && env.S3_SECRET_KEY && env.S3_ENDPOINT) {
      const client = new S3Client({
        region: env.S3_REGION,
        endpoint: env.S3_ENDPOINT,
        forcePathStyle: true,
        credentials: {
          accessKeyId: env.S3_ACCESS_KEY,
          secretAccessKey: env.S3_SECRET_KEY,
        },
      });
      const command = new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        ContentType: parsed.data.contentType,
      });
      const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
      const publicUrl = `${env.NEXT_PUBLIC_CDN_URL ?? `${env.S3_ENDPOINT}/${env.S3_BUCKET}`}/${key}`;
      return NextResponse.json({ uploadUrl, publicUrl, key });
    }

    return NextResponse.json({
      uploadUrl: null,
      publicUrl:
        "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
      key,
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate upload URL" }, { status: 400 });
  }
}
