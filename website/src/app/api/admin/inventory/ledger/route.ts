import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { generateLedgerCode, roundQty } from "@/lib/handicraft-inventory";
import { recordAdminActivity } from "@/lib/admin-activity";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const productId = req.nextUrl.searchParams.get("productId") || undefined;
  const type = req.nextUrl.searchParams.get("type") || undefined;
  const period = req.nextUrl.searchParams.get("period") || "all";

  let fromDate: Date | undefined;
  const now = new Date();
  if (period === "daily") {
    fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "weekly") {
    fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "monthly") {
    fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  const where: Record<string, unknown> = {};
  if (productId) where.productId = productId;
  if (type && type !== "ALL") where.transactionType = type;
  if (fromDate) where.createdAt = { gte: fromDate };

  const [entries, purchases, sales] = await Promise.all([
    prisma.inventoryLedger.findMany({
      where,
      include: {
        product: {
          select: { id: true, name: true, purchaseUnit: true, salesUnit: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    prisma.inventoryPurchase.findMany({
      where: {
        ...(productId ? { productId } : {}),
        ...(fromDate ? { purchaseDate: { gte: fromDate } } : {}),
      },
      select: { convertedQty: true, totalAmount: true },
    }),
    prisma.inventorySale.findMany({
      where: {
        ...(productId ? { productId } : {}),
        ...(fromDate ? { salesDate: { gte: fromDate } } : {}),
      },
      select: { salesQty: true, totalAmount: true },
    }),
  ]);

  const totalPurchaseQty = roundQty(purchases.reduce((s, p) => s + p.convertedQty, 0));
  const totalPurchaseAmount = roundQty(purchases.reduce((s, p) => s + p.totalAmount, 0));
  const totalSalesQty = roundQty(sales.reduce((s, i) => s + i.salesQty, 0));
  const totalSalesAmount = roundQty(sales.reduce((s, i) => s + i.totalAmount, 0));

  return NextResponse.json(
    {
      entries,
      report: {
        period,
        purchaseCount: purchases.length,
        totalPurchaseQty,
        totalPurchaseAmount,
        salesCount: sales.length,
        totalSalesQty,
        totalSalesAmount,
      },
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const productId = String(body.productId || "").trim();
    const newStock = roundQty(Number(body.newStock));
    const notes = String(body.notes || "Manual stock adjustment").trim();

    if (!productId || !Number.isFinite(newStock) || newStock < 0) {
      return NextResponse.json(
        { error: "Valid product and non-negative new stock are required." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new Error("PRODUCT_NOT_FOUND");

      const previousStock = roundQty(product.stock);
      const delta = roundQty(newStock - previousStock);

      const updatedProduct = await tx.product.update({
        where: { id: product.id },
        data: {
          stock: newStock,
          isAvailable: newStock > 0,
        },
      });

      const ledger = await tx.inventoryLedger.create({
        data: {
          transactionCode: generateLedgerCode("ADJUSTMENT"),
          productId: product.id,
          transactionType: "ADJUSTMENT",
          quantity: Math.abs(delta),
          originalUnit: product.salesUnit,
          convertedQty: delta,
          previousStock,
          updatedStock: newStock,
          notes,
          actorName: admin.name,
          actorId: admin.id,
        },
      });

      return { updatedProduct, ledger };
    });

    await recordAdminActivity({
      adminName: admin.name,
      action: "STOCK_ADJUSTED",
      recordId: result.updatedProduct.id,
      summary: `Adjusted ${result.updatedProduct.name} stock to ${result.updatedProduct.stock} ${result.updatedProduct.salesUnit}`,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    console.error("POST /api/admin/inventory/ledger error:", error);
    return NextResponse.json({ error: "Failed to adjust stock." }, { status: 500 });
  }
}
