import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id }, { orderNumber: id }],
      userId: user.id,
    },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  let addedCount = 0;
  const skipped: string[] = [];

  for (const item of order.items) {
    const product = await prisma.product.findUnique({
      where: { id: item.productId },
    });

    if (!product || !product.isAvailable || product.stock <= 0) {
      skipped.push(item.productName);
      continue;
    }

    const qty = Math.min(item.quantity, product.stock);
    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: user.id, productId: product.id } },
    });

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.id, productId: product.id } },
      update: { quantity: Math.min(product.stock, (existing?.quantity || 0) + qty) },
      create: { userId: user.id, productId: product.id, quantity: qty },
    });
    addedCount++;
  }

  return NextResponse.json({
    ok: true,
    addedCount,
    skipped,
  });
}
