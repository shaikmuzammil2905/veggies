import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFallbackStore } from "@/lib/fallback-operations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const count = await prisma.category.count();
    if (count === 0) {
      return NextResponse.json(
        { categories: getFallbackStore().categories.filter((c) => c.isActive) },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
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
    return NextResponse.json(
      { categories: getFallbackStore().categories.filter((c) => c.isActive) },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
