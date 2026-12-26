import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const PURCHASES_KEY = "inventory/purchases.json";

export interface S3PurchaseRecord {
  id: string;
  productId: string;
  productName: string;
  salesUnit: string;
  purchaseDate: string;
  supplierName: string;
  purchaseQty: number;
  purchaseUnit: string;
  conversionQty: number;
  convertedQty: number;
  unitPrice: number;
  subtotal: number;
  expense1Label: string;
  expense1Amount: number;
  expense2Label: string;
  expense2Amount: number;
  totalAmount: number;
  notes?: string | null;
  createdBy: string;
  createdAt: string;
}

let memoryPurchases: S3PurchaseRecord[] = [];

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function readS3Purchases(): Promise<S3PurchaseRecord[]> {
  if (!isS3Configured()) return memoryPurchases;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: PURCHASES_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) return memoryPurchases;
    const parsed = JSON.parse(raw) as { purchases?: S3PurchaseRecord[] };
    if (Array.isArray(parsed.purchases)) {
      memoryPurchases = parsed.purchases;
      return parsed.purchases;
    }
    return memoryPurchases;
  } catch {
    return memoryPurchases;
  }
}

export async function appendS3Purchase(
  record: S3PurchaseRecord
): Promise<S3PurchaseRecord[]> {
  const current = await readS3Purchases();
  const next = [record, ...current].slice(0, 500);
  memoryPurchases = next;
  if (!isS3Configured()) return next;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: PURCHASES_KEY,
      Body: JSON.stringify({ purchases: next, updatedAt: new Date().toISOString() }),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
  return next;
}
