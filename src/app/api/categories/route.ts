import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FALLBACK_CATEGORIES } from "@/lib/fallback-catalog";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    console.warn("GET /api/categories DB fallback:", error);
    return NextResponse.json({ categories: FALLBACK_CATEGORIES });
  }
}
