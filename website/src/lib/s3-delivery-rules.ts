import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const RULES_KEY = "config/b2c-delivery-rules.json";

export interface DistanceSlab {
  id: string;
  minKm: number;
  maxKm: number;
  charge: number;
}

export interface SpecialChargeRule {
  id: string;
  label: string;
  charge: number;
  isActive: boolean;
}

export interface B2CDeliveryChargeConfig {
  isEnabled: boolean;
  version: string;
  pickupLat: number;
  pickupLng: number;
  pickupAddress: string;
  baseCharge: number;
  baseDistanceKm: number;
  perExtraKmCharge: number;
  minCharge: number;
  maxCharge: number;
  freeDeliveryAbove: number;
  maxRadiusKm: number;
  slabs: DistanceSlab[];
  specialCharges: SpecialChargeRule[];
  updatedAt: string;
}

// Default: disabled with zero example rates until Admin explicitly configures & enables
const DEFAULT_CONFIG: B2CDeliveryChargeConfig = {
  isEnabled: false,
  version: "v1",
  pickupLat: 17.4948,
  pickupLng: 78.3996,
  pickupAddress: "The Veggies Central Hub, Miyapur, Hyderabad",
  baseCharge: 0,
  baseDistanceKm: 0,
  perExtraKmCharge: 0,
  minCharge: 0,
  maxCharge: 0,
  freeDeliveryAbove: 500,
  maxRadiusKm: 25,
  slabs: [],
  specialCharges: [],
  updatedAt: new Date().toISOString(),
};

let memoryConfig: B2CDeliveryChargeConfig = { ...DEFAULT_CONFIG };

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function readB2CDeliveryRules(): Promise<B2CDeliveryChargeConfig> {
  if (!isS3Configured()) return memoryConfig;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: RULES_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) return memoryConfig;
    const parsed = JSON.parse(raw) as B2CDeliveryChargeConfig;
    if (parsed && typeof parsed.isEnabled === "boolean") {
      memoryConfig = parsed;
      return parsed;
    }
    return memoryConfig;
  } catch {
    return memoryConfig;
  }
}

export async function writeB2CDeliveryRules(
  config: B2CDeliveryChargeConfig
): Promise<B2CDeliveryChargeConfig> {
  const payload: B2CDeliveryChargeConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  memoryConfig = payload;
  if (!isS3Configured()) return payload;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: RULES_KEY,
      Body: JSON.stringify(payload),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
  return payload;
}
