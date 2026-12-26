import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getCurrentUser } from "@/lib/auth";
import { isS3Configured, uploadToS3 } from "@/lib/s3";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const key = req.nextUrl.searchParams.get("key") || "";
  if (!key) return NextResponse.json({ error: "File key required" }, { status: 400 });

  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  if (!isAdmin && !key.includes(user.id)) {
    return NextResponse.json({ error: "Forbidden: Private document access denied" }, { status: 403 });
  }

  if (!isS3Configured()) {
    return NextResponse.json({ error: "AWS S3 not configured" }, { status: 503 });
  }

  try {
    const client = new S3Client({
      region: process.env.AWS_REGION || "ap-south-2",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
      },
    });
    const res = await client.send(
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET!,
        Key: key,
      })
    );
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) return NextResponse.json({ error: "File not found" }, { status: 404 });

    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": res.ContentType || "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to retrieve private file" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const folder = String(formData.get("folder") || `private/${user.id}`);
  const isPrivate = String(formData.get("isPrivate") || "true") === "true";

  if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploaded = await uploadToS3({
    buffer,
    contentType: file.type || "application/octet-stream",
    folder,
    originalName: file.name,
  });

  try {
    await prisma.storedFile.create({
      data: {
        key: uploaded.key,
        url: isPrivate ? `/api/files/private?key=${encodeURIComponent(uploaded.key)}` : uploaded.url,
        folder,
        originalName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: buffer.byteLength,
        isPrivate,
        uploadedBy: user.id,
      },
    });
  } catch {
    // ignore DB log error if S3 upload succeeded
  }

  return NextResponse.json({
    ok: true,
    key: uploaded.key,
    url: isPrivate ? `/api/files/private?key=${encodeURIComponent(uploaded.key)}` : uploaded.url,
    isPrivate,
  });
}
