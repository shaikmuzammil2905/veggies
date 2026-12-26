import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { readS3Orders } from "@/lib/s3-orders";
import { readS3Catalog } from "@/lib/s3-catalog";
import { getHotelConfigForUser } from "@/lib/s3-hotel-pricing";
import { calculateEffectiveUnitPrice } from "@/lib/pricing";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ items: [] }, { headers: NO_CACHE });
  }
  if (user.accountType !== "B2B") {
    return NextResponse.json({ items: [] }, { headers: NO_CACHE });
  }

  // Load hotel's own custom prices (isolated to user.id)
  const hotelCfg = await getHotelConfigForUser(user.id).catch(() => null);
  const hotelPrices = hotelCfg?.prices || {};

  // Gather this hotel's historical ordered product IDs / names from Prisma & S3
  const recentMap = new Map<
    string,
    { productId: string; productName: string; lastQty: number; lastOrderedAt: string }
  >();

  try {
    const dbOrders = await prisma.order.findMany({
      where: { userId: user.id, buyerAccountType: "B2B" },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    });
    for (const ord of dbOrders) {
      for (const it of ord.items) {
        if (!recentMap.has(it.productId)) {
          recentMap.set(it.productId, {
            productId: it.productId,
            productName: it.productName,
            lastQty: it.quantity,
            lastOrderedAt: ord.createdAt.toISOString(),
          });
        }
      }
    }
  } catch {
    // ignore DB errors
  }

  const s3Orders = await readS3Orders().catch(() => []);
  for (const ord of s3Orders) {
    if (ord.userId !== user.id || ord.buyerAccountType !== "B2B") continue;
    for (const it of ord.items || []) {
      const pid = it.productId || it.id;
      if (pid && !recentMap.has(pid)) {
        recentMap.set(pid, {
          productId: pid,
          productName: it.productName,
          lastQty: it.quantity,
          lastOrderedAt: ord.createdAt,
        });
      }
    }
  }

  if (recentMap.size === 0) {
    return NextResponse.json({ items: [] }, { headers: NO_CACHE });
  }

  // Resolve current catalog info, stock, availability, and hotel-specific price
  const s3Catalog = await readS3Catalog().catch(() => null);
  let dbProducts: Array<{
    id: string;
    name: string;
    slug: string;
    unit: string;
    b2cPrice: number;
    b2bPrice: number;
    stock: number;
    isAvailable: boolean;
    images: Array<{ url: string }>;
    bulkTiers: Array<{ minQty: number; pricePerUnit: number }>;
  }> = [];

  try {
    dbProducts = await prisma.product.findMany({
      where: { id: { in: Array.from(recentMap.keys()) } },
      include: {
        images: { orderBy: { displayOrder: "asc" }, take: 1 },
        bulkTiers: { orderBy: { minQty: "asc" } },
      },
    });
  } catch {
    // ignore
  }

  const items = Array.from(recentMap.values())
    .slice(0, 12)
    .map((rec) => {
      const dbProd = dbProducts.find((p) => p.id === rec.productId);
      const s3Prod = s3Catalog?.products.find(
        (p) => p.id === rec.productId || p.name === rec.productName
      );
      const prod = dbProd || s3Prod;
      if (!prod) return null;

      const pricing = calculateEffectiveUnitPrice(
        prod,
        user,
        rec.lastQty || 1,
        hotelPrices[prod.id] ?? null
      );

      return {
        id: prod.id,
        name: prod.name,
        slug: prod.slug,
        unit: prod.unit,
        b2cPrice: prod.b2cPrice,
        b2bPrice: prod.b2bPrice,
        effectivePrice: pricing.unitPrice,
        hotelPriceApplied: pricing.hotelPriceApplied,
        isB2BApplied: pricing.isB2BApplied,
        stock: prod.stock,
        isAvailable: prod.isAvailable,
        primaryImage: prod.images?.[0]?.url || "/images/products/tomato.jpg",
        lastQty: rec.lastQty || 1,
        lastOrderedAt: rec.lastOrderedAt,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ items }, { headers: NO_CACHE });
}
