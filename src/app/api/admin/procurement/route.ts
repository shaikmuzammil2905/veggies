import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const statusFilter = req.nextUrl.searchParams.get("status");
  const orders = await prisma.order.findMany({
    where: statusFilter
      ? { status: statusFilter }
      : { status: { in: ["PLACED", "CONFIRMED", "PACKED"] } },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  const map = new Map<
    string,
    {
      productName: string;
      unit: string;
      totalQuantity: number;
      orderCount: number;
      orderNumbers: string[];
    }
  >();

  for (const order of orders) {
    for (const item of order.items) {
      const key = `${item.productId}__${item.unit}`;
      const existing = map.get(key);
      if (existing) {
        existing.totalQuantity += item.quantity;
        if (!existing.orderNumbers.includes(order.orderNumber)) {
          existing.orderCount += 1;
          existing.orderNumbers.push(order.orderNumber);
        }
      } else {
        map.set(key, {
          productName: item.productName,
          unit: item.unit,
          totalQuantity: item.quantity,
          orderCount: 1,
          orderNumbers: [order.orderNumber],
        });
      }
    }
  }

  return NextResponse.json({
    items: Array.from(map.values()).sort((a, b) => b.totalQuantity - a.totalQuantity),
    totalOrders: orders.length,
  });
}
