import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import {
  computeConvertedQty,
  formatRemainingStock,
  generateLedgerCode,
  roundQty,
} from "../src/lib/handicraft-inventory";

const prisma = new PrismaClient();

async function run() {
  const category = await prisma.category.findFirstOrThrow();

  // TEST 1: Box to KG
  const boxProd = await prisma.product.create({
    data: {
      categoryId: category.id,
      name: "Test Handicraft Material (Box)",
      slug: `test-box-${Date.now()}`,
      description: "Test Box to KG product",
      unit: "KG",
      purchaseUnit: "Box",
      salesUnit: "KG",
      conversionQty: 25,
      purchasePrice: 1000,
      b2cPrice: 60,
      b2bPrice: 50,
      minStockAlert: 10,
      stock: 0,
    },
  });

  // 1. Purchase 10 Boxes (10 * 25 = 250 KG)
  const boxConverted = computeConvertedQty(10, "Box", 25);
  assert.equal(boxConverted, 250);

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: boxProd.id },
      data: {
        stock: { increment: boxConverted },
        totalPurchasedBase: { increment: boxConverted },
      },
    });
    await tx.inventoryPurchase.create({
      data: {
        productId: boxProd.id,
        supplierName: "Test Supplier",
        purchaseQty: 10,
        purchaseUnit: "Box",
        conversionQty: 25,
        convertedQty: 250,
        unitPrice: 1000,
        totalAmount: 10000,
      },
    });
    await tx.inventoryLedger.create({
      data: {
        transactionCode: generateLedgerCode("PURCHASE"),
        productId: boxProd.id,
        transactionType: "PURCHASE",
        quantity: 10,
        originalUnit: "Box",
        convertedQty: 250,
        previousStock: 0,
        updatedStock: 250,
      },
    });
  });

  const afterBoxPurchase = await prisma.product.findUniqueOrThrow({ where: { id: boxProd.id } });
  assert.equal(afterBoxPurchase.stock, 250, "Test 1: Total stock must be 250 KG");

  // 2. Sell 112.5 KG
  await prisma.$transaction(async (tx) => {
    const dec = await tx.product.updateMany({
      where: { id: boxProd.id, stock: { gte: 112.5 } },
      data: { stock: { decrement: 112.5 }, totalSoldBase: { increment: 112.5 } },
    });
    assert.equal(dec.count, 1);
    await tx.inventorySale.create({
      data: {
        productId: boxProd.id,
        customerName: "Test Customer",
        salesQty: 112.5,
        salesUnit: "KG",
        sellingPrice: 60,
        totalAmount: 6750,
      },
    });
    await tx.inventoryLedger.create({
      data: {
        transactionCode: generateLedgerCode("SALE"),
        productId: boxProd.id,
        transactionType: "SALE",
        quantity: 112.5,
        originalUnit: "KG",
        convertedQty: -112.5,
        previousStock: 250,
        updatedStock: 137.5,
      },
    });
  });

  const afterBoxSale = await prisma.product.findUniqueOrThrow({ where: { id: boxProd.id } });
  assert.equal(roundQty(afterBoxSale.stock), 137.5, "Test 1: Remaining must be 137.5 KG");
  const boxFmt = formatRemainingStock(afterBoxSale.stock, "Box", "KG", 25);
  assert.equal(boxFmt.displayText, "5 Full Boxes + 12.5 KG Remaining");
  assert.equal(boxFmt.decimalUnits, 5.5);

  // Verify oversell protection
  const overSell = await prisma.product.updateMany({
    where: { id: boxProd.id, stock: { gte: 138 } },
    data: { stock: { decrement: 138 } },
  });
  assert.equal(overSell.count, 0, "Oversell must be prevented atomically");

  // TEST 2: Dozen to Pieces
  const dozProd = await prisma.product.create({
    data: {
      categoryId: category.id,
      name: "Test Handicraft Item (Dozen)",
      slug: `test-doz-${Date.now()}`,
      description: "Test Dozen to Pieces product",
      unit: "Piece",
      purchaseUnit: "Dozen",
      salesUnit: "Piece",
      conversionQty: 12,
      purchasePrice: 600,
      b2cPrice: 70,
      b2bPrice: 55,
      minStockAlert: 12,
      stock: 0,
    },
  });

  const dozConverted = computeConvertedQty(10, "Dozen", 12);
  assert.equal(dozConverted, 120);

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: dozProd.id },
      data: {
        stock: { increment: 120 },
        totalPurchasedBase: { increment: 120 },
      },
    });
    await tx.inventoryPurchase.create({
      data: {
        productId: dozProd.id,
        supplierName: "Artisan Guild",
        purchaseQty: 10,
        purchaseUnit: "Dozen",
        conversionQty: 12,
        convertedQty: 120,
        unitPrice: 600,
        totalAmount: 6000,
      },
    });
    await tx.inventoryLedger.create({
      data: {
        transactionCode: generateLedgerCode("PURCHASE"),
        productId: dozProd.id,
        transactionType: "PURCHASE",
        quantity: 10,
        originalUnit: "Dozen",
        convertedQty: 120,
        previousStock: 0,
        updatedStock: 120,
      },
    });
  });

  const afterDozPurchase = await prisma.product.findUniqueOrThrow({ where: { id: dozProd.id } });
  assert.equal(afterDozPurchase.stock, 120, "Test 2: Total stock must be 120 Pieces");

  await prisma.$transaction(async (tx) => {
    const dec = await tx.product.updateMany({
      where: { id: dozProd.id, stock: { gte: 30 } },
      data: { stock: { decrement: 30 }, totalSoldBase: { increment: 30 } },
    });
    assert.equal(dec.count, 1);
    await tx.inventorySale.create({
      data: {
        productId: dozProd.id,
        customerName: "Boutique Client",
        salesQty: 30,
        salesUnit: "Piece",
        sellingPrice: 70,
        totalAmount: 2100,
      },
    });
    await tx.inventoryLedger.create({
      data: {
        transactionCode: generateLedgerCode("SALE"),
        productId: dozProd.id,
        transactionType: "SALE",
        quantity: 30,
        originalUnit: "Piece",
        convertedQty: -30,
        previousStock: 120,
        updatedStock: 90,
      },
    });
  });

  const afterDozSale = await prisma.product.findUniqueOrThrow({ where: { id: dozProd.id } });
  assert.equal(afterDozSale.stock, 90, "Test 2: Remaining must be 90 Pieces");
  const dozFmt = formatRemainingStock(afterDozSale.stock, "Dozen", "Piece", 12);
  assert.equal(dozFmt.displayText, "7 Dozen + 6 Pieces");

  // TEST 3: Persistence & Ledger Verification
  const ledgerRows = await prisma.inventoryLedger.findMany({
    where: { productId: { in: [boxProd.id, dozProd.id] } },
  });
  assert.equal(ledgerRows.length, 4, "Test 3: 4 ledger entries must be persisted");

  // Clean up test products so DB remains at clean zero-stock Handicraft baseline
  await prisma.product.deleteMany({
    where: { id: { in: [boxProd.id, dozProd.id] } },
  });

  console.log("ALL 3 MANDATORY HANDICRAFT TESTS PASSED:");
  console.log("- Test 1 (Box -> KG):", boxFmt.displayText, `(${afterBoxSale.stock} KG)`);
  console.log("- Test 2 (Dozen -> Pieces):", dozFmt.displayText, `(${afterDozSale.stock} Pieces)`);
  console.log("- Test 3 (Atomic DB & Ledger Sync):", `${ledgerRows.length} ledger rows verified`);
}

run()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
