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
import { appendS3Purchase, readS3Purchases } from "@/lib/s3-purchases";
import { readS3Catalog, writeS3Catalog } from "@/lib/s3-catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const productId = req.nextUrl.searchParams.get("productId") || undefined;

  let dbPurchases: Array<{
    id: string;
    productId: string;
    purchaseDate: Date | string;
    supplierName: string;
    purchaseQty: number;
    purchaseUnit: string;
    conversionQty: number;
    convertedQty: number;
    unitPrice: number;
    subtotal: number;
    expense1Label: string | null;
    expense1Amount: number;
    expense2Label: string | null;
    expense2Amount: number;
    totalAmount: number;
    notes: string | null;
    product: {
      id: string;
      name: string;
      purchaseUnit: string;
      salesUnit: string;
      conversionQty: number;
      stock: number;
    };
  }> = [];

  try {
    dbPurchases = await prisma.inventoryPurchase.findMany({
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
  } catch {
    // ignore DB errors on read-only serverless
  }

  const s3Purchases = await readS3Purchases().catch(() => []);
  const filteredS3 = productId
    ? s3Purchases.filter((p) => p.productId === productId)
    : s3Purchases;

  const seenIds = new Set(dbPurchases.map((p) => p.id));
  const merged = [
    ...dbPurchases,
    ...filteredS3
      .filter((p) => !seenIds.has(p.id))
      .map((p) => ({
        ...p,
        product: {
          id: p.productId,
          name: p.productName,
          purchaseUnit: p.purchaseUnit,
          salesUnit: p.salesUnit,
          conversionQty: p.conversionQty,
          stock: 0,
        },
      })),
  ];

  return NextResponse.json(
    { purchases: merged },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

interface PurchaseLineInput {
  productId: string;
  purchaseQty: number;
  purchaseUnit?: string;
  conversionQty?: number;
  unitPrice: number;
  expense1Label?: string;
  expense1Amount?: number;
  expense2Label?: string;
  expense2Amount?: number;
  notes?: string | null;
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const supplierName = String(body.supplierName || "Direct Purchase").trim() || "Direct Purchase";
    const purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : new Date();

    const lines: PurchaseLineInput[] = Array.isArray(body.items)
      ? body.items
      : [
          {
            productId: body.productId,
            purchaseQty: body.purchaseQty,
            purchaseUnit: body.purchaseUnit,
            conversionQty: body.conversionQty,
            unitPrice: body.unitPrice,
            expense1Label: body.expense1Label,
            expense1Amount: body.expense1Amount,
            expense2Label: body.expense2Label,
            expense2Amount: body.expense2Amount,
            notes: body.notes,
          },
        ];

    if (lines.length === 0) {
      return NextResponse.json({ error: "At least one item is required." }, { status: 400 });
    }

    const createdPurchases: unknown[] = [];
    let lastProduct: unknown = null;
    let lastLedger: unknown = null;

    for (const line of lines) {
      const productId = String(line.productId || "").trim();
      const purchaseQty = Number(line.purchaseQty);
      const unitPrice = Number(line.unitPrice ?? 0);
      const expense1Label = String(line.expense1Label || "Hammali").trim() || "Hammali";
      const expense1Amount = Math.max(0, roundQty(Number(line.expense1Amount || 0)));
      const expense2Label = String(line.expense2Label || "Kiraya").trim() || "Kiraya";
      const expense2Amount = Math.max(0, roundQty(Number(line.expense2Amount || 0)));
      const notes = line.notes ? String(line.notes).trim() : null;

      if (!productId) {
        return NextResponse.json({ error: "Product is required." }, { status: 400 });
      }
      if (!Number.isFinite(purchaseQty) || purchaseQty <= 0) {
        return NextResponse.json(
          { error: "Quantity must be greater than 0." },
          { status: 400 }
        );
      }
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return NextResponse.json(
          { error: "Rate must be 0 or greater." },
          { status: 400 }
        );
      }

      const subtotal = roundQty(purchaseQty * unitPrice);
      const totalAmount = roundQty(subtotal + expense1Amount + expense2Amount);
      const purchaseUnit = normalizePurchaseUnit(line.purchaseUnit || "KG");
      const conversionQty = Number(line.conversionQty) > 0 ? Number(line.conversionQty) : 1;
      const convertedQty = computeConvertedQty(purchaseQty, purchaseUnit, conversionQty);

      let prodName = "Product";
      let salesUnit = "KG";
      let purchaseRecordId = `pur-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      try {
        const result = await prisma.$transaction(async (tx) => {
          const product = await tx.product.findUnique({ where: { id: productId } });
          if (!product) throw new Error("PRODUCT_NOT_FOUND");

          prodName = product.name;
          salesUnit = product.salesUnit;
          const effUnit = normalizePurchaseUnit(line.purchaseUnit || product.purchaseUnit);
          const effConv = Number(line.conversionQty) > 0 ? Number(line.conversionQty) : product.conversionQty;
          const effConverted = computeConvertedQty(purchaseQty, effUnit, effConv);

          const previousStock = roundQty(product.stock);
          const updatedStock = roundQty(previousStock + effConverted);

          const updatedProduct = await tx.product.update({
            where: { id: product.id },
            data: {
              stock: updatedStock,
              totalPurchasedBase: roundQty(product.totalPurchasedBase + effConverted),
              isAvailable: updatedStock > 0,
            },
          });

          const purchase = await tx.inventoryPurchase.create({
            data: {
              productId: product.id,
              purchaseDate,
              supplierName,
              purchaseQty: roundQty(purchaseQty),
              purchaseUnit: effUnit,
              conversionQty: roundQty(effConv),
              convertedQty: effConverted,
              unitPrice: roundQty(unitPrice),
              subtotal,
              expense1Label,
              expense1Amount,
              expense2Label,
              expense2Amount,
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
              originalUnit: effUnit,
              convertedQty: effConverted,
              previousStock,
              updatedStock,
              referenceId: purchase.id,
              notes:
                notes ||
                `Purchased ${purchaseQty} ${effUnit} (Sub: ₹${subtotal}, ${expense1Label}: ₹${expense1Amount}, ${expense2Label}: ₹${expense2Amount}, Total: ₹${totalAmount})`,
              actorName: admin.name,
              actorId: admin.id,
            },
          });

          return { purchase, product: updatedProduct, ledger };
        });

        purchaseRecordId = result.purchase.id;
        createdPurchases.push(result.purchase);
        lastProduct = {
          ...result.product,
          formattedStock: formatRemainingStock(
            result.product.stock,
            result.product.purchaseUnit,
            result.product.salesUnit,
            result.product.conversionQty
          ),
        };
        lastLedger = result.ledger;
      } catch {
        // Fallback to S3 catalog & S3 purchases
        const catalog = await readS3Catalog().catch(() => null);
        if (catalog) {
          const idx = catalog.products.findIndex((p) => p.id === productId);
          if (idx >= 0) {
            prodName = catalog.products[idx].name;
            salesUnit = catalog.products[idx].unit || "KG";
            catalog.products[idx].stock = roundQty(catalog.products[idx].stock + convertedQty);
            catalog.products[idx].isAvailable = catalog.products[idx].stock > 0;
            await writeS3Catalog(catalog).catch(() => {});
          }
        }
      }

      const s3Record = {
        id: purchaseRecordId,
        productId,
        productName: prodName,
        salesUnit,
        purchaseDate: purchaseDate.toISOString(),
        supplierName,
        purchaseQty: roundQty(purchaseQty),
        purchaseUnit,
        conversionQty: roundQty(conversionQty),
        convertedQty,
        unitPrice: roundQty(unitPrice),
        subtotal,
        expense1Label,
        expense1Amount,
        expense2Label,
        expense2Amount,
        totalAmount,
        notes,
        createdBy: admin.name,
        createdAt: new Date().toISOString(),
      };
      await appendS3Purchase(s3Record).catch(() => {});
      if (createdPurchases.length === 0) createdPurchases.push(s3Record);

      recordAdminActivity({
        adminName: admin.name,
        action: "PURCHASE_RECORDED",
        recordId: purchaseRecordId,
        summary: `Purchased ${purchaseQty} ${purchaseUnit} of ${prodName} (Sub: ₹${subtotal}, ${expense1Label}: ₹${expense1Amount}, ${expense2Label}: ₹${expense2Amount}, Final Total: ₹${totalAmount})`,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        purchase: createdPurchases[0],
        purchases: createdPurchases,
        product: lastProduct,
        ledger: lastLedger,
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
