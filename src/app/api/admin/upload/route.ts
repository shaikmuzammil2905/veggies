import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteFromS3, isS3Configured, listS3Media, uploadToS3 } from "@/lib/s3";

async function requireMediaManager() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "EDITOR")) {
    return null;
  }
  return user;
}

export async function GET(req: NextRequest) {
  const user = await requireMediaManager();
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (!isS3Configured()) {
    return NextResponse.json({ configured: false, files: [] });
  }

  try {
    const prefix = req.nextUrl.searchParams.get("prefix") || undefined;
    const files = await listS3Media(prefix);
    return NextResponse.json({ configured: true, files });
  } catch (error) {
    console.error("GET /api/admin/upload error:", error);
    return NextResponse.json(
      { error: "Failed to list S3 media files." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await requireMediaManager();
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "products");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!isS3Configured()) {
      const base64 = buffer.toString("base64");
      const dataUrl = `data:${file.type || "image/jpeg"};base64,${base64}`;
      return NextResponse.json({ ok: true, key: null, url: dataUrl, storage: "inline" });
    }

    const uploaded = await uploadToS3({
      buffer,
      contentType: file.type || "image/jpeg",
      folder,
      originalName: file.name || "upload.jpg",
    });

    return NextResponse.json({ ok: true, ...uploaded, storage: "s3" });
  } catch (error) {
    console.error("POST /api/admin/upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await requireMediaManager();
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const key = req.nextUrl.searchParams.get("key");
  if (!key) return NextResponse.json({ error: "S3 key is required." }, { status: 400 });

  try {
    await deleteFromS3(key);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/upload error:", error);
    return NextResponse.json({ error: "Failed to delete file from S3." }, { status: 500 });
  }
}
