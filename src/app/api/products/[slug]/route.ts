import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateEffectiveUnitPrice } from "@/lib/pricing";
import { FALLBACK_PRODUCTS } from "@/lib/fallback-catalog";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  try {
    const user = await getCurrentUser().catch(() => null);

    const product = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        bulkTiers: { orderBy: { minQty: "asc" } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const pricing = calculateEffectiveUnitPrice(product, user, 1);
    return NextResponse.json({
      product: {
        ...product,
        effectivePrice: pricing.unitPrice,
        isB2BApplied: pricing.isB2BApplied,
        primaryImage: product.images[0]?.url || "/images/products/tomato.svg",
      },
    });
  } catch (error) {
    console.warn("GET /api/products/[slug] DB fallback:", error);
    const fallback = FALLBACK_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
    if (!fallback) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product: fallback });
  }
}
