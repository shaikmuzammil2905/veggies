import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateEffectiveUnitPrice } from "@/lib/pricing";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Catalog } from "@/lib/s3-catalog";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const user = await getCurrentUser().catch(() => null);

  const getFallback = async () => {
    let sourceProducts = getFallbackStore().products;
    try {
      const s3Catalog = await readS3Catalog();
      sourceProducts = s3Catalog.products;
    } catch {
      // ignore if S3 unavailable
    }
    const fallback = sourceProducts.find(
      (p) => p.slug === slug || p.id === slug
    );
    if (!fallback) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    const pricing = calculateEffectiveUnitPrice(fallback, user, 1);
    return NextResponse.json(
      {
        product: {
          ...fallback,
          effectivePrice: pricing.unitPrice,
          isB2BApplied: pricing.isB2BApplied,
          primaryImage: fallback.images[0]?.url || "/images/products/tomato.jpg",
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  };

  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        bulkTiers: { orderBy: { minQty: "asc" } },
      },
    });

    if (!product) {
      const total = await prisma.product.count();
      if (total === 0) return await getFallback();
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const pricing = calculateEffectiveUnitPrice(product, user, 1);
    return NextResponse.json(
      {
        product: {
          ...product,
          effectivePrice: pricing.unitPrice,
          isB2BApplied: pricing.isB2BApplied,
          primaryImage: product.images[0]?.url || "/images/products/tomato.jpg",
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return await getFallback();
  }
}
