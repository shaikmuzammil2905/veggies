import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from "./fallback-catalog";
import { isS3Configured } from "./s3";

const CATALOG_KEY = "catalog/store.json";

export interface S3CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface S3CatalogProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  stock: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isFreshArrival: boolean;
  isTodaySpecial: boolean;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; displayOrder: number }>;
  bulkTiers: Array<{ id: string; minQty: number; pricePerUnit: number }>;
}

export interface S3CatalogData {
  version?: string;
  categories: S3CatalogCategory[];
  products: S3CatalogProduct[];
  updatedAt: string;
}

const CATALOG_VERSION = "pdf-198-v1";

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

function buildInitialCatalog(): S3CatalogData {
  const categories: S3CatalogCategory[] = FALLBACK_CATEGORIES.map((c, idx) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description || "",
    imageUrl: c.imageUrl,
    displayOrder: c.displayOrder ?? idx + 1,
    isActive: true,
  }));

  const products: S3CatalogProduct[] = FALLBACK_PRODUCTS.map((p) => {
    const cat = categories.find((c) => c.slug === p.categorySlug) || categories[0];
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      categoryId: cat.id,
      description: p.description,
      unit: p.unit,
      b2cPrice: p.b2cPrice,
      b2bPrice: p.b2bPrice,
      stock: p.stock,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isFreshArrival: p.isFreshArrival,
      isTodaySpecial: p.isTodaySpecial,
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
      category: { id: cat.id, name: cat.name, slug: cat.slug },
      images: [{ id: `${p.id}-img-0`, url: p.primaryImage, displayOrder: 0 }],
      bulkTiers: [],
    };
  });

  return {
    version: CATALOG_VERSION,
    categories,
    products,
    updatedAt: new Date().toISOString(),
  };
}

export async function readS3Catalog(): Promise<S3CatalogData> {
  if (!isS3Configured()) {
    throw new Error("Database unavailable and AWS S3 is not configured.");
  }

  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();

  try {
    const res = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: CATALOG_KEY,
      })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) {
      const seed = buildInitialCatalog();
      await writeS3Catalog(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as S3CatalogData;
    if (parsed.version !== CATALOG_VERSION) {
      const upgraded = buildInitialCatalog();
      await writeS3Catalog(upgraded);
      return upgraded;
    }
    return {
      version: parsed.version,
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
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
      const seed = buildInitialCatalog();
      await writeS3Catalog(seed);
      return seed;
    }
    throw error;
  }
}

export async function writeS3Catalog(data: S3CatalogData): Promise<void> {
  if (!isS3Configured()) {
    throw new Error("Database unavailable and AWS S3 is not configured.");
  }
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  const payload: S3CatalogData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: CATALOG_KEY,
      Body: JSON.stringify(payload),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
}
