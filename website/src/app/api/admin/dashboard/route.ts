import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export const dynamic = "force-dynamic";

function buildFallbackDashboard() {
  const store = getFallbackStore();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const paidOrders = store.orders.filter((o) => o.paymentStatus === "PAID");
  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const b2bRevenue = paidOrders
    .filter((o) => o.buyerAccountType === "B2B")
    .reduce((s, o) => s + o.totalAmount, 0);
  const b2cRevenue = paidOrders
    .filter((o) => o.buyerAccountType === "B2C")
    .reduce((s, o) => s + o.totalAmount, 0);

  return {
    stats: {
      totalOrders: store.orders.length,
      todayOrders: store.orders.filter((o) => new Date(o.createdAt) >= todayStart).length,
      totalRevenue,
      b2bRevenue,
      b2cRevenue,
      totalUsers: store.users.length,
      b2bUsers: store.users.filter((u) => u.accountType === "B2B").length,
      b2cUsers: store.users.filter((u) => u.accountType === "B2C").length,
      pendingDeliveries: store.orders.filter((o) =>
        ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"].includes(o.status)
      ).length,
      pendingApprovals: store.users.filter(
        (u) => u.accountType === "B2B" && u.businessStatus === "PENDING"
      ).length,
    },
    recentOrders: store.orders.slice(0, 10),
    payments: store.orders
      .map((o) =>
        o.payment
          ? {
              ...o.payment,
              order: { orderNumber: o.orderNumber, buyerAccountType: o.buyerAccountType },
            }
          : null
      )
      .filter(Boolean),
  };
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  try {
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

    return NextResponse.json(
      {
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
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      {
        stats: {
          totalOrders: 0,
          todayOrders: 0,
          totalRevenue: 0,
          b2bRevenue: 0,
          b2cRevenue: 0,
          totalUsers: 0,
          b2bUsers: 0,
          b2cUsers: 0,
          pendingDeliveries: 0,
          pendingApprovals: 0,
        },
        recentOrders: [],
        payments: [],
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
