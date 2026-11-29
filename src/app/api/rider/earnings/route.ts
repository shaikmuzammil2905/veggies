import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export async function GET() {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formatEarnings = (
    list: Array<{
      id: string;
      amount: number;
      incentive: number;
      settlementStatus: string;
      orderNumber: string;
      createdAt: Date | string;
    }>
  ) => {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const weekStart = new Date(now.getTime() - 7 * 86400000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const sum = (items: typeof list) =>
      items.reduce((s, e) => s + e.amount + e.incentive, 0);

    return {
      summary: {
        today: sum(list.filter((e) => new Date(e.createdAt) >= todayStart)),
        weekly: sum(list.filter((e) => new Date(e.createdAt) >= weekStart)),
        monthly: sum(list.filter((e) => new Date(e.createdAt) >= monthStart)),
        lifetime: sum(list),
        pendingSettlement: sum(list.filter((e) => e.settlementStatus === "PENDING")),
        paidSettlement: sum(list.filter((e) => e.settlementStatus === "PAID")),
        completedDeliveries: list.length,
      },
      earnings: list.map((e) => ({
        id: e.id,
        baseFee: e.amount,
        distanceBonus: 0,
        tipAmount: 0,
        incentive: e.incentive,
        totalEarning: e.amount + e.incentive,
        payoutStatus: e.settlementStatus,
        createdAt: e.createdAt,
        order: { orderNumber: e.orderNumber, total: 0 },
      })),
    };
  };

  try {
    const earnings = await prisma.riderEarning.findMany({
      where: { riderId: user.riderProfile.id },
      orderBy: { createdAt: "desc" },
    });
    if (earnings.length === 0) {
      return NextResponse.json(formatEarnings(getFallbackStore().earnings));
    }
    return NextResponse.json(formatEarnings(earnings));
  } catch {
    return NextResponse.json(formatEarnings(getFallbackStore().earnings));
  }
}
