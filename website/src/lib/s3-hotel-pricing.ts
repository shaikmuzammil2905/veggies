import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const HOTEL_PRICING_KEY = "b2b/hotel-pricing.json";

export type BillingMethodOption =
  | "DIRECT_BILLING"
  | "PAY_ON_DELIVERY"
  | "ONLINE"
  | "CREDIT";

export interface S3HotelConfig {
  userId: string;
  billingMethods: BillingMethodOption[];
  creditApproved: boolean;
  prices: Record<string, number>; // productId -> customPrice
  updatedAt: string;
}

export interface S3HotelPricingStore {
  hotels: Record<string, S3HotelConfig>;
  updatedAt: string;
}

let memoryStore: S3HotelPricingStore = {
  hotels: {},
  updatedAt: new Date().toISOString(),
};

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function readS3HotelPricing(): Promise<S3HotelPricingStore> {
  if (!isS3Configured()) return memoryStore;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: HOTEL_PRICING_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) return memoryStore;
    const parsed = JSON.parse(raw) as S3HotelPricingStore;
    if (parsed && typeof parsed.hotels === "object") {
      memoryStore = parsed;
      return parsed;
    }
    return memoryStore;
  } catch {
    return memoryStore;
  }
}

export async function writeS3HotelPricing(
  store: S3HotelPricingStore
): Promise<void> {
  const payload: S3HotelPricingStore = {
    hotels: store.hotels || {},
    updatedAt: new Date().toISOString(),
  };
  memoryStore = payload;
  if (!isS3Configured()) return;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: HOTEL_PRICING_KEY,
      Body: JSON.stringify(payload),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
}

export async function getHotelConfigForUser(
  userId: string
): Promise<S3HotelConfig> {
  const store = await readS3HotelPricing();
  return (
    store.hotels[userId] || {
      userId,
      billingMethods: ["DIRECT_BILLING", "PAY_ON_DELIVERY", "ONLINE"],
      creditApproved: false,
      prices: {},
      updatedAt: new Date().toISOString(),
    }
  );
}

export async function setHotelProductPrices(
  userId: string,
  updates: Array<{ productId: string; customPrice: number | null }>
): Promise<S3HotelConfig> {
  const store = await readS3HotelPricing();
  const current: S3HotelConfig = store.hotels[userId] || {
    userId,
    billingMethods: ["DIRECT_BILLING", "PAY_ON_DELIVERY", "ONLINE"],
    creditApproved: false,
    prices: {},
    updatedAt: new Date().toISOString(),
  };
  const nextPrices = { ...current.prices };
  for (const u of updates) {
    if (u.customPrice === null || !Number.isFinite(u.customPrice) || u.customPrice <= 0) {
      delete nextPrices[u.productId];
    } else {
      nextPrices[u.productId] = Math.round(u.customPrice * 100) / 100;
    }
  }
  const updated: S3HotelConfig = {
    ...current,
    prices: nextPrices,
    updatedAt: new Date().toISOString(),
  };
  store.hotels[userId] = updated;
  await writeS3HotelPricing(store);
  return updated;
}

export async function setHotelBillingConfig(
  userId: string,
  billingMethods: BillingMethodOption[],
  creditApproved: boolean
): Promise<S3HotelConfig> {
  const store = await readS3HotelPricing();
  const current: S3HotelConfig = store.hotels[userId] || {
    userId,
    billingMethods: ["DIRECT_BILLING", "PAY_ON_DELIVERY", "ONLINE"],
    creditApproved: false,
    prices: {},
    updatedAt: new Date().toISOString(),
  };
  const normalizedMethods = creditApproved
    ? billingMethods
    : billingMethods.filter((m) => m !== "CREDIT");
  const updated: S3HotelConfig = {
    ...current,
    billingMethods: normalizedMethods.length > 0 ? normalizedMethods : ["ONLINE"],
    creditApproved,
    updatedAt: new Date().toISOString(),
  };
  store.hotels[userId] = updated;
  await writeS3HotelPricing(store);
  return updated;
}
