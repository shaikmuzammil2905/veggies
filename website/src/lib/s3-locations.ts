import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const LOCATIONS_KEY = "locations/store.json";

export type LocationCategory =
  | "ADMIN"
  | "STAFF"
  | "B2B"
  | "B2C"
  | "RIDER";

export interface S3LocationRecord {
  userId: string;
  name: string;
  mobile?: string | null;
  category: LocationCategory;
  lat: number;
  lng: number;
  accuracy?: number | null;
  address?: string | null;
  city?: string | null;
  isOnline?: boolean;
  permissionGranted: boolean;
  activeOrderId?: string | null;
  activeOrderNumber?: string | null;
  deliveryStatus?: string | null;
  updatedAt: string;
}

let memoryLocations: S3LocationRecord[] = [];

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function readS3Locations(): Promise<S3LocationRecord[]> {
  if (!isS3Configured()) return memoryLocations;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: LOCATIONS_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) return memoryLocations;
    const parsed = JSON.parse(raw) as { locations?: S3LocationRecord[] };
    if (Array.isArray(parsed.locations)) {
      memoryLocations = parsed.locations;
      return parsed.locations;
    }
    return memoryLocations;
  } catch {
    return memoryLocations;
  }
}

export async function upsertS3Location(
  record: S3LocationRecord
): Promise<S3LocationRecord[]> {
  const current = await readS3Locations();
  const next = [
    record,
    ...current.filter((l) => l.userId !== record.userId),
  ].slice(0, 500);
  memoryLocations = next;
  if (!isS3Configured()) return next;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: LOCATIONS_KEY,
      Body: JSON.stringify({ locations: next, updatedAt: new Date().toISOString() }),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
  return next;
}
