import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatRemainingStock, roundQty } from "@/lib/handicraft-inventory";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const products = await prisma.product.findMany({
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { displayOrder: "asc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    });

    const purchases = await prisma.inventoryPurchase.findMany({
      select: { purchaseQty: true, purchaseUnit: true, convertedQty: true },
    });

    let totalPurchasedBoxes = 0;
    let totalPurchasedDozens = 0;
    for (const p of purchases) {
      if (p.purchaseUnit === "Box") totalPurchasedBoxes += p.purchaseQty;
      if (p.purchaseUnit === "Dozen") totalPurchasedDozens += p.purchaseQty;
    }

    let totalPurchasedKg = 0;
    let totalSoldKg = 0;
    let remainingKg = 0;
    let availableBoxes = 0;

    let totalSoldPieces = 0;
    let remainingPieces = 0;

    const enriched = products.map((p) => {
      const formatted = formatRemainingStock(
        p.stock,
        p.purchaseUnit,
        p.salesUnit,
        p.conversionQty
      );

      if (p.salesUnit === "KG") {
        totalPurchasedKg += p.totalPurchasedBase;
        totalSoldKg += p.totalSoldBase;
        remainingKg += p.stock;
        if (p.purchaseUnit === "Box" && p.conversionQty > 0) {
          availableBoxes += p.stock / p.conversionQty;
        }
      } else {
        totalSoldPieces += p.totalSoldBase;
        remainingPieces += p.stock;
      }

      const isLowStock = p.stock <= p.minStockAlert;

      return {
        ...p,
        formattedStock: formatted,
        isLowStock,
      };
    });

    const lowStockAlerts = enriched.filter((p) => p.isLowStock);

    return NextResponse.json(
      {
        summary: {
          totalProducts: products.length,
          totalPurchasedBoxes: roundQty(totalPurchasedBoxes),
          totalPurchasedKg: roundQty(totalPurchasedKg),
          totalSoldKg: roundQty(totalSoldKg),
          availableBoxes: roundQty(availableBoxes),
          remainingKg: roundQty(remainingKg),
          totalPurchasedDozens: roundQty(totalPurchasedDozens),
          totalSoldPieces: roundQty(totalSoldPieces),
          remainingPieces: roundQty(remainingPieces),
          lowStockCount: lowStockAlerts.length,
        },
        products: enriched,
        lowStockAlerts,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("GET /api/admin/inventory/dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to load inventory dashboard." },
      { status: 500 }
    );
  }
}
