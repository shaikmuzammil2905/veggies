import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isS3Configured(): boolean {
  return Boolean(
    process.env.AWS_REGION &&
      process.env.AWS_S3_BUCKET &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
  );
}

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export function getPublicS3Url(key: string): string {
  const cfDomain = process.env.AWS_CLOUDFRONT_DOMAIN?.replace(/\/$/, "");
  if (cfDomain) {
    return `${cfDomain}/${key}`;
  }
  const bucket = process.env.AWS_S3_BUCKET || "theveggies";
  const region = process.env.AWS_REGION || "ap-south-2";
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

export async function uploadToS3(params: {
  buffer: Buffer;
  contentType: string;
  folder: string;
  originalName: string;
}): Promise<{ key: string; url: string }> {
  if (!isS3Configured()) {
    throw new Error("AWS S3 is not configured in environment variables.");
  }

  const mime = params.contentType.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error(`Unsupported file type: ${mime}`);
  }
  if (params.buffer.byteLength > MAX_FILE_BYTES) {
    throw new Error("File size exceeds 5 MB limit.");
  }

  const cleanFolder = params.folder.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/|\/$/g, "") || "products";
  const ext = params.originalName.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "jpg";
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const key = `${cleanFolder}/${uniqueName}`;

  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getS3Client();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: params.buffer,
      ContentType: mime,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return {
    key,
    url: getPublicS3Url(key),
  };
}

export async function listS3Media(prefix?: string) {
  if (!isS3Configured()) return [];
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getS3Client();

  const res = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix || undefined,
      MaxKeys: 100,
    })
  );

  return (res.Contents || [])
    .filter((obj) => Boolean(obj.Key))
    .map((obj) => ({
      key: obj.Key!,
      url: getPublicS3Url(obj.Key!),
      size: obj.Size || 0,
      lastModified: obj.LastModified ? obj.LastModified.toISOString() : null,
    }))
    .sort((a, b) => (b.lastModified || "").localeCompare(a.lastModified || ""));
}

export async function deleteFromS3(key: string) {
  if (!isS3Configured()) return;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}
