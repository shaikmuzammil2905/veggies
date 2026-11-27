import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    totalOrders,
    todayOrders,
    paidOrders,
    totalUsers,
    b2bUsers,
    b2cUsers,
    pendingDeliveries,
    pendingApprovals,
    recentOrders,
    payments,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.order.findMany({
      where: { paymentStatus: "PAID" },
      select: { totalAmount: true, buyerAccountType: true, createdAt: true },
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.count({ where: { role: "CUSTOMER", accountType: "B2B" } }),
    prisma.user.count({ where: { role: "CUSTOMER", accountType: "B2C" } }),
    prisma.order.count({
      where: { status: { in: ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"] } },
    }),
    prisma.user.count({
      where: { accountType: "B2B", businessStatus: "PENDING" },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, mobile: true, accountType: true } },
        items: true,
      },
    }),
    prisma.payment.findMany({
      take: 25,
      orderBy: { createdAt: "desc" },
      include: {
        order: { select: { orderNumber: true, buyerAccountType: true } },
      },
    }),
  ]);

  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const b2bRevenue = paidOrders
    .filter((o) => o.buyerAccountType === "B2B")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const b2cRevenue = paidOrders
    .filter((o) => o.buyerAccountType === "B2C")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return NextResponse.json({
    stats: {
      totalOrders,
      todayOrders,
      totalRevenue,
      b2bRevenue,
      b2cRevenue,
      totalUsers,
      b2bUsers,
      b2cUsers,
      pendingDeliveries,
      pendingApprovals,
    },
    recentOrders,
    payments,
  });
}
