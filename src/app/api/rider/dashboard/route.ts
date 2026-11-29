import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";

export async function GET() {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const riderId = user.riderProfile.id;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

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

  const activeOrders = assignments.filter((a) =>
    ["ASSIGNED", "REACHED_PICKUP", "PICKED_UP", "ON_THE_WAY"].includes(a.status)
  );
  const completedToday = assignments.filter(
    (a) => a.status === "DELIVERED" && a.deliveredAt && a.deliveredAt >= todayStart
  ).length;
  const onTheWayCount = assignments.filter((a) =>
    ["PICKED_UP", "ON_THE_WAY"].includes(a.status)
  ).length;
  const todaysOrdersCount = assignments.filter((a) => a.assignedAt >= todayStart).length;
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
      todaysOrders: todaysOrdersCount || activeOrders.length,
      completed: completedToday,
      onTheWay: onTheWayCount,
      todaysEarnings: earningsToday,
    },
    activeOrders,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (typeof body.isOnline === "boolean") data.isOnline = body.isOnline;
  if (typeof body.currentLat === "number" && typeof body.currentLng === "number") {
    data.currentLat = body.currentLat;
    data.currentLng = body.currentLng;
    data.lastLocationAt = new Date();
  }

  const updated = await prisma.riderProfile.update({
    where: { id: user.riderProfile.id },
    data,
  });

  return NextResponse.json({ riderProfile: updated });
}
