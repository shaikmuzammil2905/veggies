import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";

export async function GET() {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const earnings = await prisma.riderEarning.findMany({
    where: { riderId: user.riderProfile.id },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(now.getTime() - 7 * 86400000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const sum = (list: typeof earnings) =>
    list.reduce((s, e) => s + e.amount + e.incentive, 0);

  return NextResponse.json({
    summary: {
      today: sum(earnings.filter((e) => e.createdAt >= todayStart)),
      weekly: sum(earnings.filter((e) => e.createdAt >= weekStart)),
      monthly: sum(earnings.filter((e) => e.createdAt >= monthStart)),
      lifetime: sum(earnings),
      pendingSettlement: sum(earnings.filter((e) => e.settlementStatus === "PENDING")),
      paidSettlement: sum(earnings.filter((e) => e.settlementStatus === "PAID")),
      completedDeliveries: earnings.length,
    },
    earnings,
  });
}
