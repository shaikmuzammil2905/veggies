import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  computeConvertedQty,
  formatRemainingStock,
  generateLedgerCode,
  normalizePurchaseUnit,
  roundQty,
} from "@/lib/handicraft-inventory";
import { recordAdminActivity } from "@/lib/admin-activity";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const productId = req.nextUrl.searchParams.get("productId") || undefined;

  const purchases = await prisma.inventoryPurchase.findMany({
    where: productId ? { productId } : undefined,
    include: {
      product: {
        select: {
          id: true,
          name: true,
          purchaseUnit: true,
          salesUnit: true,
          conversionQty: true,
          stock: true,
        },
      },
    },
    orderBy: [{ purchaseDate: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  return NextResponse.json(
    { purchases },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const productId = String(body.productId || "").trim();
    const supplierName = String(body.supplierName || "").trim();
    const purchaseQty = Number(body.purchaseQty);
    const unitPrice = Number(body.unitPrice ?? 0);
    const notes = body.notes ? String(body.notes).trim() : null;
    const purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : new Date();

    if (!productId) {
      return NextResponse.json({ error: "Product is required." }, { status: 400 });
    }
    if (!supplierName) {
      return NextResponse.json({ error: "Supplier name is required." }, { status: 400 });
    }
    if (!Number.isFinite(purchaseQty) || purchaseQty <= 0) {
      return NextResponse.json(
        { error: "Purchase quantity must be greater than 0." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return NextResponse.json(
        { error: "Unit price must be 0 or greater." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const purchaseUnit = normalizePurchaseUnit(body.purchaseUnit || product.purchaseUnit);
      const conversionQty =
        Number(body.conversionQty) > 0 ? Number(body.conversionQty) : product.conversionQty;
      const convertedQty = computeConvertedQty(purchaseQty, purchaseUnit, conversionQty);

      const previousStock = roundQty(product.stock);
      const updatedStock = roundQty(previousStock + convertedQty);
      const totalAmount = roundQty(purchaseQty * unitPrice);

      const updatedProduct = await tx.product.update({
        where: { id: product.id },
        data: {
          stock: updatedStock,
          totalPurchasedBase: roundQty(product.totalPurchasedBase + convertedQty),
          isAvailable: updatedStock > 0,
        },
      });

      const purchase = await tx.inventoryPurchase.create({
        data: {
          productId: product.id,
          purchaseDate,
          supplierName,
          purchaseQty: roundQty(purchaseQty),
          purchaseUnit,
          conversionQty: roundQty(conversionQty),
          convertedQty,
          unitPrice: roundQty(unitPrice),
          totalAmount,
          notes,
          createdBy: admin.name,
        },
      });

      const ledger = await tx.inventoryLedger.create({
        data: {
          transactionCode: generateLedgerCode("PURCHASE"),
          productId: product.id,
          transactionType: "PURCHASE",
          quantity: roundQty(purchaseQty),
          originalUnit: purchaseUnit,
          convertedQty,
          previousStock,
          updatedStock,
          referenceId: purchase.id,
          notes: notes || `Purchased ${purchaseQty} ${purchaseUnit} from ${supplierName}`,
          actorName: admin.name,
          actorId: admin.id,
        },
      });

      return { purchase, product: updatedProduct, ledger };
    });

    await recordAdminActivity({
      adminName: admin.name,
      action: "PURCHASE_RECORDED",
      recordId: result.purchase.id,
      summary: `Purchased ${result.purchase.purchaseQty} ${result.purchase.purchaseUnit} (${result.purchase.convertedQty} ${result.product.salesUnit}) of ${result.product.name}`,
    });

    return NextResponse.json(
      {
        ok: true,
        purchase: result.purchase,
        product: {
          ...result.product,
          formattedStock: formatRemainingStock(
            result.product.stock,
            result.product.purchaseUnit,
            result.product.salesUnit,
            result.product.conversionQty
          ),
        },
        ledger: result.ledger,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json({ error: "Selected product not found." }, { status: 404 });
    }
    console.error("POST /api/admin/inventory/purchases error:", error);
    return NextResponse.json({ error: "Failed to record purchase." }, { status: 500 });
  }
}
