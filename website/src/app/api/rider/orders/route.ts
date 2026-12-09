import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export async function GET(req: NextRequest) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const filter = req.nextUrl.searchParams.get("filter") || "ALL";
  const applyFilter = <T extends { status: string }>(list: T[]) =>
    list.filter((a) => {
      if (filter === "NEW") return a.status === "ASSIGNED";
      if (filter === "ONGOING")
        return [
          "ACCEPTED",
          "PREPARING",
          "READY_FOR_PICKUP",
          "REACHED_PICKUP",
          "PICKED_UP",
          "ON_THE_WAY",
          "OUT_FOR_DELIVERY",
        ].includes(a.status);
      if (filter === "COMPLETED") return a.status === "DELIVERED";
      if (filter === "CANCELLED") return ["FAILED", "CANCELLED"].includes(a.status);
      return true;
    });

  const getFallback = () => {
    const store = getFallbackStore();
    const matchedRider = store.riders.find(
      (r) =>
        r.id === user.riderProfile?.id ||
        r.riderCode === user.riderProfile?.riderCode ||
        r.userId === user.id
    );
    const targetRiderId = matchedRider?.id || user.riderProfile?.id;
    const list = store.assignments
      .filter((a) => a.riderId === targetRiderId)
      .map((a) => {
        const order = store.orders.find((o) => o.id === a.orderId)!;
        return {
          ...a,
          order: { ...order, total: order.totalAmount },
        };
      });
    return NextResponse.json({ assignments: applyFilter(list) });
  };

  try {
    const anyAssignment = await prisma.riderAssignment.count();
    if (anyAssignment === 0) return getFallback();

    const assignments = await prisma.riderAssignment.findMany({
      where: { riderId: user.riderProfile.id },
      include: {
        order: {
          include: {
            items: true,
            user: { select: { name: true, mobile: true, accountType: true } },
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

    const mapped = assignments.map((a) => ({
      ...a,
      order: { ...a.order, total: a.order.totalAmount },
    }));

    return NextResponse.json({ assignments: applyFilter(mapped) });
  } catch {
    return getFallback();
  }
}
