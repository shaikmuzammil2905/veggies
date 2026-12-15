import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminOrStaff } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Orders } from "@/lib/s3-orders";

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
  const admin = await requireAdminOrStaff();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const s3Orders = await readS3Orders().catch(() => []);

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
      prisma.order.count().catch(() => 0),
      prisma.order.count({ where: { createdAt: { gte: todayStart } } }).catch(() => 0),
      prisma.order.findMany({
        where: { paymentStatus: "PAID" },
        select: { totalAmount: true, buyerAccountType: true, createdAt: true },
      }).catch(() => []),
      prisma.user.count({ where: { role: "CUSTOMER" } }).catch(() => 0),
      prisma.user.count({ where: { role: "CUSTOMER", accountType: "B2B" } }).catch(() => 0),
      prisma.user.count({ where: { role: "CUSTOMER", accountType: "B2C" } }).catch(() => 0),
      prisma.order.count({
        where: { status: { in: ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"] } },
      }).catch(() => 0),
      prisma.user.count({
        where: { accountType: "B2B", businessStatus: "PENDING" },
      }).catch(() => 0),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, mobile: true, accountType: true } },
          items: true,
        },
      }).catch(() => []),
      prisma.payment.findMany({
        take: 25,
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderNumber: true, buyerAccountType: true } },
        },
      }).catch(() => []),
    ]);

    const dbNums = new Set(recentOrders.map((o) => o.orderNumber));
    const uniqueS3 = s3Orders.filter((o) => !dbNums.has(o.orderNumber));
    const s3Today = uniqueS3.filter((o) => new Date(o.createdAt) >= todayStart).length;
    const s3Paid = uniqueS3.filter((o) => o.paymentStatus === "PAID");
    const s3Pending = uniqueS3.filter((o) =>
      ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"].includes(o.status)
    ).length;

    const totalRevenue =
      paidOrders.reduce((sum, o) => sum + o.totalAmount, 0) +
      s3Paid.reduce((sum, o) => sum + o.totalAmount, 0);
    const b2bRevenue =
      paidOrders
        .filter((o) => o.buyerAccountType === "B2B")
        .reduce((sum, o) => sum + o.totalAmount, 0) +
      s3Paid
        .filter((o) => o.buyerAccountType === "B2B")
        .reduce((sum, o) => sum + o.totalAmount, 0);
    const b2cRevenue =
      paidOrders
        .filter((o) => o.buyerAccountType === "B2C")
        .reduce((sum, o) => sum + o.totalAmount, 0) +
      s3Paid
        .filter((o) => o.buyerAccountType === "B2C")
        .reduce((sum, o) => sum + o.totalAmount, 0);

    const mergedRecent = [...recentOrders, ...uniqueS3]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 10);

    const mergedPayments = [
      ...payments,
      ...uniqueS3
        .filter((o) => o.payment)
        .map((o) => ({
          ...o.payment!,
          order: {
            orderNumber: o.orderNumber,
            buyerAccountType: o.buyerAccountType,
          },
        })),
    ].slice(0, 25);

    return NextResponse.json(
      {
        stats: {
          totalOrders: totalOrders + uniqueS3.length,
          todayOrders: todayOrders + s3Today,
          totalRevenue,
          b2bRevenue,
          b2cRevenue,
          totalUsers,
          b2bUsers,
          b2cUsers,
          pendingDeliveries: pendingDeliveries + s3Pending,
          pendingApprovals,
        },
        recentOrders: mergedRecent,
        payments: mergedPayments,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    const s3Paid = s3Orders.filter((o) => o.paymentStatus === "PAID");
    return NextResponse.json(
      {
        stats: {
          totalOrders: s3Orders.length,
          todayOrders: s3Orders.filter((o) => new Date(o.createdAt) >= todayStart).length,
          totalRevenue: s3Paid.reduce((s, o) => s + o.totalAmount, 0),
          b2bRevenue: s3Paid
            .filter((o) => o.buyerAccountType === "B2B")
            .reduce((s, o) => s + o.totalAmount, 0),
          b2cRevenue: s3Paid
            .filter((o) => o.buyerAccountType === "B2C")
            .reduce((s, o) => s + o.totalAmount, 0),
          totalUsers: 0,
          b2bUsers: 0,
          b2cUsers: 0,
          pendingDeliveries: s3Orders.filter((o) =>
            ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"].includes(o.status)
          ).length,
          pendingApprovals: 0,
        },
        recentOrders: s3Orders.slice(0, 10),
        payments: [],
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
