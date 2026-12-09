import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Catalog } from "@/lib/s3-catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const s3OrFallback = async () => {
    try {
      const s3 = await readS3Catalog();
      const activeCats = s3.categories
        .filter((c) => c.isActive)
        .map((c) => ({
          ...c,
          _count: { products: s3.products.filter((p) => p.categoryId === c.id).length },
        }));
      return NextResponse.json(
        { categories: activeCats },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    } catch {
      return NextResponse.json(
        { categories: getFallbackStore().categories.filter((c) => c.isActive) },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
  };

  try {
    const count = await prisma.category.count();
    if (count === 0) {
      return await s3OrFallback();
    }
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
    return NextResponse.json(
      { categories },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return await s3OrFallback();
  }
}
