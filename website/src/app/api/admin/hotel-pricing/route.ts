import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import {
  getHotelConfigForUser,
  readS3HotelPricing,
  setHotelBillingConfig,
  setHotelProductPrices,
  type BillingMethodOption,
} from "@/lib/s3-hotel-pricing";
import { readS3Catalog } from "@/lib/s3-catalog";
import { createAndPushNotification } from "@/lib/expo-push";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const requestedHotelId = req.nextUrl.searchParams.get("hotelId");

  // Non-admins can ONLY read their own hotel billing config (never other hotels!)
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    const cfg = await getHotelConfigForUser(user.id);
    return NextResponse.json(
      {
        config: {
          userId: user.id,
          billingMethods: cfg.billingMethods,
          creditApproved: cfg.creditApproved,
        },
      },
      { headers: NO_CACHE }
    );
  }

  // Admin: return list of B2B hotels, products, and selected hotel's custom pricing
  let hotels: Array<{
    id: string;
    name: string;
    mobile: string | null;
    email: string | null;
    businessStatus: string;
    isBlocked: boolean;
    businessProfile?: {
      businessName: string;
      businessType: string;
      businessAddress: string;
      allowPayLater: boolean;
      billingMethods: string;
    } | null;
  }> = [];

  try {
    hotels = await prisma.user.findMany({
      where: { accountType: "B2B" },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
        businessStatus: true,
        isBlocked: true,
        businessProfile: {
          select: {
            businessName: true,
            businessType: true,
            businessAddress: true,
            allowPayLater: true,
            billingMethods: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    // ignore DB errors
  }

  let products: Array<{
    id: string;
    name: string;
    unit: string;
    b2cPrice: number;
    b2bPrice: number;
    isAvailable: boolean;
    primaryImage: string;
  }> = [];

  try {
    const dbProducts = await prisma.product.findMany({
      include: { images: { orderBy: { displayOrder: "asc" }, take: 1 } },
      orderBy: { name: "asc" },
    });
    if (dbProducts.length > 0) {
      products = dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        unit: p.unit,
        b2cPrice: p.b2cPrice,
        b2bPrice: p.b2bPrice,
        isAvailable: p.isAvailable,
        primaryImage: p.images[0]?.url || "/images/products/tomato.jpg",
      }));
    }
  } catch {
    // ignore
  }

  if (products.length === 0) {
    const s3Cat = await readS3Catalog().catch(() => null);
    if (s3Cat) {
      products = s3Cat.products.map((p) => ({
        id: p.id,
        name: p.name,
        unit: p.unit,
        b2cPrice: p.b2cPrice,
        b2bPrice: p.b2bPrice,
        isAvailable: p.isAvailable,
        primaryImage: p.images[0]?.url || "/images/products/tomato.jpg",
      }));
    }
  }

  const s3Store = await readS3HotelPricing();
  const targetHotelId = requestedHotelId || hotels[0]?.id || "";
  const selectedConfig = targetHotelId
    ? s3Store.hotels[targetHotelId] || (await getHotelConfigForUser(targetHotelId))
    : null;

  return NextResponse.json(
    {
      hotels,
      products,
      selectedHotelConfig: selectedConfig,
    },
    { headers: NO_CACHE }
  );
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const hotelId = String(body.hotelId || "").trim();
  if (!hotelId) {
    return NextResponse.json({ error: "Hotel ID is required." }, { status: 400 });
  }

  // Update billing config if provided
  if (Array.isArray(body.billingMethods) || typeof body.creditApproved === "boolean") {
    const billingMethods = (Array.isArray(body.billingMethods)
      ? body.billingMethods
      : ["DIRECT_BILLING", "PAY_ON_DELIVERY", "ONLINE"]) as BillingMethodOption[];
    const creditApproved = Boolean(body.creditApproved);
    const updatedCfg = await setHotelBillingConfig(hotelId, billingMethods, creditApproved);

    try {
      await prisma.businessProfile.updateMany({
        where: { userId: hotelId },
        data: {
          allowPayLater: creditApproved,
          billingMethods: updatedCfg.billingMethods.join(","),
        },
      });
    } catch {
      // ignore DB errors
    }

    return NextResponse.json({ ok: true, config: updatedCfg }, { headers: NO_CACHE });
  }

  // Update single or bulk hotel prices
  const updates: Array<{ productId: string; customPrice: number | null }> = Array.isArray(
    body.updates
  )
    ? body.updates
    : [
        {
          productId: String(body.productId || ""),
          customPrice:
            body.customPrice === null || body.customPrice === ""
              ? null
              : Number(body.customPrice),
        },
      ];

  const validUpdates = updates.filter((u) => u.productId);
  if (validUpdates.length === 0) {
    return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
  }

  const updatedCfg = await setHotelProductPrices(hotelId, validUpdates);

  // Sync to Prisma HotelProductPrice
  try {
    for (const u of validUpdates) {
      if (u.customPrice === null || !Number.isFinite(u.customPrice) || u.customPrice <= 0) {
        await prisma.hotelProductPrice.deleteMany({
          where: { userId: hotelId, productId: u.productId },
        });
      } else {
        await prisma.hotelProductPrice.upsert({
          where: { userId_productId: { userId: hotelId, productId: u.productId } },
          update: { customPrice: u.customPrice },
          create: { userId: hotelId, productId: u.productId, customPrice: u.customPrice },
        });
      }
    }
  } catch {
    // ignore DB errors if S3 succeeded
  }

  await createAndPushNotification({
    userId: hotelId,
    title: "Hotel Pricing Updated",
    message: `Your custom B2B hotel pricing has been updated (${validUpdates.length} item${validUpdates.length > 1 ? "s" : ""}).`,
    type: "INFO",
    link: "/",
  }).catch(() => {});

  return NextResponse.json({ ok: true, config: updatedCfg }, { headers: NO_CACHE });
}
