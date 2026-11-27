import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateEffectiveUnitPrice } from "@/lib/pricing";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = req.nextUrl;

    const categorySlug = searchParams.get("category");
    const q = searchParams.get("q")?.trim();
    const sort = searchParams.get("sort") || "popular";
    const availableOnly = searchParams.get("available") === "true";
    const minPrice = Number(searchParams.get("minPrice") || 0);
    const maxPrice = Number(searchParams.get("maxPrice") || 0);
    const section = searchParams.get("section"); // featured | bestseller | fresh | special

    const where: Record<string, unknown> = {};
    if (categorySlug && categorySlug !== "all") {
      where.category = { slug: categorySlug, isActive: true };
    } else {
      where.category = { isActive: true };
    }
    if (availableOnly) {
      where.isAvailable = true;
      where.stock = { gt: 0 };
    }
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { description: { contains: q } },
      ];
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
          : [{ isBestSeller: "desc" }, { isFeatured: "desc" }, { name: "asc" }],
    });

    const mapped = products
      .map((p) => {
        const pricing = calculateEffectiveUnitPrice(p, user, 1);
        return {
          ...p,
          effectivePrice: pricing.unitPrice,
          isB2BApplied: pricing.isB2BApplied,
          primaryImage: p.images[0]?.url || "/images/products/tomato.svg",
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

    return NextResponse.json({ products: mapped });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json({ error: "Failed to load products." }, { status: 500 });
  }
}
