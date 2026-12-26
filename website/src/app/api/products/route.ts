import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateEffectiveUnitPrice, formatUnitLabel } from "@/lib/pricing";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Catalog } from "@/lib/s3-catalog";
import { getHotelConfigForUser } from "@/lib/s3-hotel-pricing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const categorySlug = searchParams.get("category");
  const q = searchParams.get("q")?.trim();
  const sort = searchParams.get("sort") || "popular";
  const availableOnly = searchParams.get("available") === "true";
  const includeHidden = searchParams.get("includeHidden") === "true";
  const minPrice = Number(searchParams.get("minPrice") || 0);
  const maxPrice = Number(searchParams.get("maxPrice") || 0);
  const section = searchParams.get("section");

  const user = await getCurrentUser().catch(() => null);
  const isAdminUser = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const showHidden = includeHidden && isAdminUser;

  // Load isolated custom hotel pricing ONLY for this authenticated B2B user
  let hotelPrices: Record<string, number> = {};
  if (user?.accountType === "B2B" && user?.businessStatus === "APPROVED") {
    const cfg = await getHotelConfigForUser(user.id).catch(() => null);
    if (cfg?.prices) hotelPrices = { ...cfg.prices };
    try {
      const dbHotelPrices = await prisma.hotelProductPrice.findMany({
        where: { userId: user.id },
        select: { productId: true, customPrice: true },
      });
      for (const row of dbHotelPrices) {
        hotelPrices[row.productId] = row.customPrice;
      }
    } catch {
      // ignore DB errors
    }
  }

  const mapCatalogProducts = (
    rawList: ReturnType<typeof getFallbackStore>["products"]
  ) => {
    const mapped = rawList
      .filter((p) => {
        if (!showHidden && !p.isAvailable) return false;
        if (categorySlug && categorySlug !== "all" && p.category?.slug !== categorySlug) return false;
        if (availableOnly && (!p.isAvailable || p.stock <= 0)) return false;
        if (
          q &&
          !(p.name || "").toLowerCase().includes(q.toLowerCase()) &&
          !(p.description || "").toLowerCase().includes(q.toLowerCase())
        ) {
          return false;
        }
        if (section === "featured" && !p.isFeatured) return false;
        if (section === "bestseller" && !p.isBestSeller) return false;
        if (section === "fresh" && !p.isFreshArrival) return false;
        if (section === "special" && !p.isTodaySpecial) return false;
        return true;
      })
      .map((p) => {
        const pricing = calculateEffectiveUnitPrice(p, user, 1, hotelPrices[p.id] ?? null);
        return {
          ...p,
          unitDisplay: formatUnitLabel(p.unit),
          categorySlug: p.category?.slug || "",
          effectivePrice: pricing.unitPrice,
          isB2BApplied: pricing.isB2BApplied,
          hotelPriceApplied: pricing.hotelPriceApplied,
          primaryImage: p.images?.[0]?.url || "/images/products/tomato.jpg",
        };
      })
      .filter((p) => {
        if (minPrice > 0 && p.effectivePrice < minPrice) return false;
        if (maxPrice > 0 && p.effectivePrice > maxPrice) return false;
        return true;
      });

    if (sort === "price_asc") {
      mapped.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (sort === "price_desc") {
      mapped.sort((a, b) => b.effectivePrice - a.effectivePrice);
    }

    return NextResponse.json(
      { products: mapped },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  };

  const buildFallback = async () => {
    try {
      const s3Catalog = await readS3Catalog();
      return mapCatalogProducts(s3Catalog.products);
    } catch {
      return mapCatalogProducts(getFallbackStore().products);
    }
  };

  try {
    const totalCount = await prisma.product.count();
    if (totalCount === 0) {
      return await buildFallback();
    }

    const where: Record<string, unknown> = {};
    if (categorySlug && categorySlug !== "all") {
      where.category = { slug: categorySlug, isActive: true };
    } else {
      where.category = { isActive: true };
    }
    if (!showHidden) {
      where.isAvailable = true;
    }
    if (availableOnly) {
      where.isAvailable = true;
      where.stock = { gt: 0 };
    }
    if (q) {
      where.OR = [{ name: { contains: q } }, { description: { contains: q } }];
    }
    if (section === "featured") where.isFeatured = true;
    if (section === "bestseller") where.isBestSeller = true;
    if (section === "fresh") where.isFreshArrival = true;
    if (section === "special") where.isTodaySpecial = true;

    const products = await prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { displayOrder: "asc" } },
        bulkTiers: { orderBy: { minQty: "asc" } },
      },
      orderBy:
        sort === "newest"
          ? { createdAt: "desc" }
          : sort === "price_asc"
          ? { b2cPrice: "asc" }
          : sort === "price_desc"
          ? { b2cPrice: "desc" }
          : [{ createdAt: "desc" }, { isFeatured: "desc" }],
    });

    const mapped = products
      .map((p) => {
        const pricing = calculateEffectiveUnitPrice(p, user, 1, hotelPrices[p.id] ?? null);
        return {
          ...p,
          unitDisplay: formatUnitLabel(p.unit),
          effectivePrice: pricing.unitPrice,
          isB2BApplied: pricing.isB2BApplied,
          hotelPriceApplied: pricing.hotelPriceApplied,
          primaryImage: p.images[0]?.url || "/images/products/tomato.jpg",
        };
      })
      .filter((p) => {
        if (minPrice > 0 && p.effectivePrice < minPrice) return false;
        if (maxPrice > 0 && p.effectivePrice > maxPrice) return false;
        return true;
      });

    if (sort === "price_asc") {
      mapped.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (sort === "price_desc") {
      mapped.sort((a, b) => b.effectivePrice - a.effectivePrice);
    }

    return NextResponse.json(
      { products: mapped },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return await buildFallback();
  }
}
