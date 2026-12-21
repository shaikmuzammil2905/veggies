import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const RIDERS_KEY = "riders/store.json";

export interface S3RiderRecord {
  id: string;
  userId: string;
  riderCode: string;
  username: string;
  passwordPlain: string;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  isOnline: boolean;
  vehicleType: string;
  vehicleNumber: string;
  vehicleModel?: string | null;
  licenseNumber?: string | null;
  idNumberRef?: string | null;
  upiId?: string | null;
  currentLat?: number | null;
  currentLng?: number | null;
  lastLocationAt?: string | null;
  user: {
    id: string;
    name: string;
    mobile: string;
    email?: string | null;
    isBlocked: boolean;
  };
  createdAt: string;
}

const DEFAULT_RIDERS: S3RiderRecord[] = [
  {
    id: "rp-101",
    userId: "demo-rider",
    riderCode: "RDR-101",
    username: "vikram",
    passwordPlain: "Veggies@123",
    approvalStatus: "APPROVED",
    isOnline: true,
    vehicleType: "Electric Scooter",
    vehicleNumber: "TS09EV4421",
    vehicleModel: "Ather 450X",
    licenseNumber: "TS0920220045123",
    idNumberRef: "XXXX-XXXX-4421",
    upiId: "vikram@upi",
    currentLat: 17.4948,
    currentLng: 78.3996,
    lastLocationAt: new Date().toISOString(),
    user: {
      id: "demo-rider",
      name: "Vikram Singh",
      mobile: "9876511111",
      email: "vikram.rider@theveggies.in",
      isBlocked: false,
    },
    createdAt: "2026-11-01T00:00:00.000Z",
  },
];

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function readS3Riders(): Promise<S3RiderRecord[]> {
  if (!isS3Configured()) return [...DEFAULT_RIDERS];
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();

  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: RIDERS_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) {
      await writeS3Riders(DEFAULT_RIDERS);
      return [...DEFAULT_RIDERS];
    }
    const parsed = JSON.parse(raw) as { riders?: S3RiderRecord[] };
    return Array.isArray(parsed.riders) && parsed.riders.length > 0
      ? parsed.riders
      : [...DEFAULT_RIDERS];
  } catch (error: unknown) {
    const errName =
      typeof error === "object" && error && "name" in error
        ? String((error as { name?: string }).name)
        : "";
    const statusCode =
      typeof error === "object" &&
      error &&
      "$metadata" in error &&
      typeof (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode ===
        "number"
        ? (error as { $metadata: { httpStatusCode: number } }).$metadata.httpStatusCode
        : 0;
    if (errName === "NoSuchKey" || statusCode === 404) {
      await writeS3Riders(DEFAULT_RIDERS).catch(() => {});
      return [...DEFAULT_RIDERS];
    }
    return [...DEFAULT_RIDERS];
  }
}

export async function writeS3Riders(riders: S3RiderRecord[]): Promise<void> {
  if (!isS3Configured()) return;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: RIDERS_KEY,
      Body: JSON.stringify({ riders, updatedAt: new Date().toISOString() }),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
}

export async function upsertS3Rider(rider: S3RiderRecord): Promise<void> {
  const current = await readS3Riders();
  const next = [
    rider,
    ...current.filter((r) => r.id !== rider.id && r.riderCode !== rider.riderCode),
  ];
  await writeS3Riders(next);
}

export async function updateS3Rider(
  riderId: string,
  updater: (r: S3RiderRecord) => S3RiderRecord
): Promise<S3RiderRecord | null> {
  const current = await readS3Riders();
  let updated: S3RiderRecord | null = null;
  const next = current.map((r) => {
    if (r.id === riderId || r.userId === riderId || r.riderCode === riderId) {
      updated = updater(r);
      return updated;
    }
    return r;
  });
  if (updated) {
    await writeS3Riders(next);
  }
  return updated;
}

export async function findS3RiderByIdentifier(
  identifier: string
): Promise<S3RiderRecord | null> {
  const clean = identifier.trim().toLowerCase();
  const digits = identifier.replace(/\D/g, "").slice(-10);
  const riders = await readS3Riders();
  return (
    riders.find(
      (r) =>
        r.riderCode.toLowerCase() === clean ||
        r.username.toLowerCase() === clean ||
        (r.user.email && r.user.email.toLowerCase() === clean) ||
        (digits.length === 10 && r.user.mobile === digits)
    ) || null
  );
}
