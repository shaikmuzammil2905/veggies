import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  formatRemainingStock,
  generateLedgerCode,
  roundQty,
} from "@/lib/handicraft-inventory";
import { recordAdminActivity } from "@/lib/admin-activity";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const productId = req.nextUrl.searchParams.get("productId") || undefined;

  const sales = await prisma.inventorySale.findMany({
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
    orderBy: [{ salesDate: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  return NextResponse.json(
    { sales },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const productId = String(body.productId || "").trim();
    const customerName = String(body.customerName || "").trim();
    const salesQty = roundQty(Number(body.salesQty));
    const sellingPrice = Number(body.sellingPrice ?? 0);
    const notes = body.notes ? String(body.notes).trim() : null;
    const salesDate = body.salesDate ? new Date(body.salesDate) : new Date();

    if (!productId) {
      return NextResponse.json({ error: "Product is required." }, { status: 400 });
    }
    if (!customerName) {
      return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
    }
    if (!Number.isFinite(salesQty) || salesQty <= 0) {
      return NextResponse.json(
        { error: "Sales quantity must be greater than 0." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
      return NextResponse.json(
        { error: "Selling price must be 0 or greater." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const previousStock = roundQty(product.stock);
      if (salesQty > previousStock) {
        throw new Error(
          `INSUFFICIENT_STOCK:Available stock is ${previousStock} ${product.salesUnit}. Cannot sell ${salesQty} ${product.salesUnit}.`
        );
      }

      // Atomic conditional stock decrement to prevent race conditions
      const atomic = await tx.product.updateMany({
        where: { id: product.id, stock: { gte: salesQty } },
        data: {
          stock: { decrement: salesQty },
          totalSoldBase: { increment: salesQty },
        },
      });

      if (atomic.count === 0) {
        throw new Error(
          `INSUFFICIENT_STOCK:Concurrent update left insufficient stock for ${product.name}.`
        );
      }

      const refreshed = await tx.product.findUniqueOrThrow({ where: { id: product.id } });
      const updatedStock = roundQty(refreshed.stock);
      const updatedProduct = await tx.product.update({
        where: { id: product.id },
        data: {
          stock: updatedStock,
          totalSoldBase: roundQty(refreshed.totalSoldBase),
          isAvailable: updatedStock > 0,
        },
      });

      const totalAmount = roundQty(salesQty * sellingPrice);

      const sale = await tx.inventorySale.create({
        data: {
          productId: product.id,
          salesDate,
          customerName,
          salesQty,
          salesUnit: product.salesUnit,
          sellingPrice: roundQty(sellingPrice),
          totalAmount,
          notes,
          createdBy: admin.name,
        },
      });

      const ledger = await tx.inventoryLedger.create({
        data: {
          transactionCode: generateLedgerCode("SALE"),
          productId: product.id,
          transactionType: "SALE",
          quantity: salesQty,
          originalUnit: product.salesUnit,
          convertedQty: -salesQty,
          previousStock,
          updatedStock,
          referenceId: sale.id,
          notes: notes || `Sold ${salesQty} ${product.salesUnit} to ${customerName}`,
          actorName: admin.name,
          actorId: admin.id,
        },
      });

      return { sale, product: updatedProduct, ledger };
    });

    await recordAdminActivity({
      adminName: admin.name,
      action: "SALE_RECORDED",
      recordId: result.sale.id,
      summary: `Sold ${result.sale.salesQty} ${result.sale.salesUnit} of ${result.product.name} to ${result.sale.customerName}`,
    });

    return NextResponse.json(
      {
        ok: true,
        sale: result.sale,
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
    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json({ error: "Selected product not found." }, { status: 404 });
      }
      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        return NextResponse.json(
          { error: error.message.replace("INSUFFICIENT_STOCK:", "") },
          { status: 400 }
        );
      }
    }
    console.error("POST /api/admin/inventory/sales error:", error);
    return NextResponse.json({ error: "Failed to record sale." }, { status: 500 });
  }
}
