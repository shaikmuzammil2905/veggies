import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const ADDRESSES_KEY = "addresses/store.json";

export interface S3AddressRecord {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  mobile: string;
  houseNo: string;
  businessName?: string | null;
  street: string;
  area: string;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  instructions?: string | null;
  lat?: number | null;
  lng?: number | null;
  isDefault: boolean;
  createdAt: string;
}

let memoryAddresses: Record<string, S3AddressRecord[]> = {};

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

async function readAllS3Addresses(): Promise<Record<string, S3AddressRecord[]>> {
  if (!isS3Configured()) return memoryAddresses;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: ADDRESSES_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) return memoryAddresses;
    const parsed = JSON.parse(raw) as { byUser?: Record<string, S3AddressRecord[]> };
    if (parsed?.byUser && typeof parsed.byUser === "object") {
      memoryAddresses = parsed.byUser;
      return parsed.byUser;
    }
    return memoryAddresses;
  } catch {
    return memoryAddresses;
  }
}

async function writeAllS3Addresses(
  byUser: Record<string, S3AddressRecord[]>
): Promise<void> {
  memoryAddresses = byUser;
  if (!isS3Configured()) return;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: ADDRESSES_KEY,
      Body: JSON.stringify({ byUser, updatedAt: new Date().toISOString() }),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
}

export async function readS3AddressesForUser(
  userId: string
): Promise<S3AddressRecord[]> {
  const all = await readAllS3Addresses();
  return Array.isArray(all[userId]) ? all[userId] : [];
}

export async function upsertS3AddressForUser(
  userId: string,
  address: S3AddressRecord
): Promise<S3AddressRecord[]> {
  const all = await readAllS3Addresses();
  const current = Array.isArray(all[userId]) ? all[userId] : [];
  const cleared = address.isDefault
    ? current.map((a) => ({ ...a, isDefault: false }))
    : current;
  const next = [address, ...cleared.filter((a) => a.id !== address.id)];
  all[userId] = next;
  await writeAllS3Addresses(all);
  return next;
}

export async function deleteS3AddressForUser(
  userId: string,
  addressId: string
): Promise<S3AddressRecord[]> {
  const all = await readAllS3Addresses();
  const current = Array.isArray(all[userId]) ? all[userId] : [];
  const next = current.filter((a) => a.id !== addressId);
  all[userId] = next;
  await writeAllS3Addresses(all);
  return next;
}
