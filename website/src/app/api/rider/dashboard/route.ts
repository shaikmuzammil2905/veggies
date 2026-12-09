import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

const ACTIVE_STATUSES = [
  "ASSIGNED",
  "ACCEPTED",
  "PREPARING",
  "READY_FOR_PICKUP",
  "REACHED_PICKUP",
  "PICKED_UP",
  "ON_THE_WAY",
  "OUT_FOR_DELIVERY",
];

export async function GET() {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const riderId = user.riderProfile.id;
  const riderCode = user.riderProfile.riderCode;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const buildFallback = () => {
    const store = getFallbackStore();
    const matchedRider = store.riders.find(
      (r) => r.id === riderId || r.riderCode === riderCode || r.userId === user.id
    );
    const targetRiderId = matchedRider?.id || riderId;

    const myAssignments = store.assignments
      .filter((a) => a.riderId === targetRiderId)
      .map((a) => {
        const order = store.orders.find((o) => o.id === a.orderId)!;
        return {
          ...a,
          order: {
            ...order,
            total: order.totalAmount,
          },
        };
      });

    const activeOrders = myAssignments.filter((a) => ACTIVE_STATUSES.includes(a.status));
    const completedTotal = myAssignments.filter((a) => a.status === "DELIVERED").length;
    const cancelledTotal = myAssignments.filter((a) =>
      ["FAILED", "CANCELLED"].includes(a.status)
    ).length;
    const onTheWayCount = myAssignments.filter((a) =>
      ["PICKED_UP", "ON_THE_WAY", "OUT_FOR_DELIVERY", "READY_FOR_PICKUP"].includes(a.status)
    ).length;
    const earningsToday = store.earnings
      .filter((e) => e.riderId === targetRiderId)
      .reduce((s, e) => s + e.amount + e.incentive, 0);

    return NextResponse.json({
      rider: {
        ...user.riderProfile,
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
      },
      stats: {
        todaysOrders: myAssignments.length,
        completed: completedTotal,
        onTheWay: onTheWayCount,
        cancelled: cancelledTotal,
        todaysEarnings: earningsToday,
      },
      activeOrders,
    });
  };

  try {
    const [assignments, todayEarnings] = await Promise.all([
      prisma.riderAssignment.findMany({
        where: { riderId },
        include: {
          order: {
            include: {
              items: true,
              user: { select: { name: true, mobile: true, accountType: true } },
            },
          },
        },
        orderBy: { assignedAt: "desc" },
      }),
      prisma.riderEarning.findMany({
        where: { riderId, createdAt: { gte: todayStart } },
      }),
    ]);

    if (assignments.length === 0) {
      // Only fall back when DB itself is empty (serverless demo mode)
      const anyAssignment = await prisma.riderAssignment.count();
      if (anyAssignment === 0) return buildFallback();
    }

    const mapped = assignments.map((a) => ({
      ...a,
      order: {
        ...a.order,
        total: a.order.totalAmount,
      },
    }));

    const activeOrders = mapped.filter((a) => ACTIVE_STATUSES.includes(a.status));
    const completedCount = mapped.filter((a) => a.status === "DELIVERED").length;
    const cancelledCount = mapped.filter((a) =>
      ["FAILED", "CANCELLED"].includes(a.status)
    ).length;
    const onTheWayCount = mapped.filter((a) =>
      ["PICKED_UP", "ON_THE_WAY", "OUT_FOR_DELIVERY", "READY_FOR_PICKUP"].includes(a.status)
    ).length;
    const earningsToday = todayEarnings.reduce((s, e) => s + e.amount + e.incentive, 0);

    return NextResponse.json({
      rider: {
        ...user.riderProfile,
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
      },
      stats: {
        todaysOrders: mapped.length,
        completed: completedCount,
        onTheWay: onTheWayCount,
        cancelled: cancelledCount,
        todaysEarnings: earningsToday,
      },
      activeOrders,
    });
  } catch {
    return buildFallback();
  }
}

export async function PATCH(req: NextRequest) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  try {
    const updated = await prisma.riderProfile.update({
      where: { id: user.riderProfile.id },
      data: {
        ...(typeof body.isOnline === "boolean" ? { isOnline: body.isOnline } : {}),
        ...(typeof body.currentLat === "number" && typeof body.currentLng === "number"
          ? {
              currentLat: body.currentLat,
              currentLng: body.currentLng,
              lastLocationAt: new Date(),
            }
          : {}),
      },
    });
    return NextResponse.json({ riderProfile: updated });
  } catch {
    const store = getFallbackStore();
    const rider = store.riders.find(
      (r) =>
        r.userId === user.id ||
        r.id === user.riderProfile?.id ||
        r.riderCode === user.riderProfile?.riderCode
    );
    if (rider) {
      if (typeof body.isOnline === "boolean") rider.isOnline = body.isOnline;
      if (typeof body.currentLat === "number" && typeof body.currentLng === "number") {
        rider.currentLat = body.currentLat;
        rider.currentLng = body.currentLng;
        rider.lastLocationAt = new Date().toISOString();
      }
    }
    return NextResponse.json({ riderProfile: rider || user.riderProfile });
  }
}
