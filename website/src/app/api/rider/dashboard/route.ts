import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Orders, type S3OrderRecord } from "@/lib/s3-orders";
import { updateS3Rider } from "@/lib/s3-riders";
import { sanitizeAssignmentForRider } from "@/lib/rider-redaction";

export const dynamic = "force-dynamic";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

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

function isOrderForRider(o: S3OrderRecord, riderId: string, userId: string, riderCode: string) {
  return (
    o.driverPartnerId === riderId ||
    o.driverPartnerId === userId ||
    o.riderAssignment?.riderId === riderId ||
    o.riderAssignment?.riderId === userId ||
    (riderCode && o.riderAssignment?.rider?.riderCode === riderCode)
  );
}

function mapS3OrderToAssignment(o: S3OrderRecord, riderId: string) {
  const status = o.riderAssignment?.status || o.assignmentStatus || "ASSIGNED";
  return {
    id: o.riderAssignment?.id || `asg-${o.id}`,
    orderId: o.id,
    riderId: o.driverPartnerId || o.riderAssignment?.riderId || riderId,
    status,
    pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
    pickupCode: `PK-${String(o.orderNumber || o.id).slice(-4)}`,
    deliveryOtp: o.riderAssignment?.deliveryOtp || "1234",
    qrVerified: ["PICKED_UP", "ON_THE_WAY", "OUT_FOR_DELIVERY", "DELIVERED"].includes(status),
    failureReason: null,
    remarks: null,
    assignedAt: o.assignedAt || o.riderAssignment?.assignedAt || o.createdAt,
    pickedUpAt: null,
    deliveredAt: null,
    order: {
      ...o,
      total: o.totalAmount,
      user: {
        name: o.user?.name || "Customer",
        mobile: o.user?.mobile || "",
        accountType: o.buyerAccountType || "B2C",
      },
    },
  };
}

export async function GET() {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const riderId = user.riderProfile.id;
  const riderCode = user.riderProfile.riderCode;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const s3Orders = await readS3Orders().catch(() => [] as S3OrderRecord[]);
  const s3Mapped = s3Orders
    .filter((o) => isOrderForRider(o, riderId, user.id, riderCode))
    .map((o) => mapS3OrderToAssignment(o, riderId));

  let dbMapped: any[] = [];
  let earningsToday = 0;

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

    dbMapped = assignments.map((a) => ({
      ...a,
      order: {
        ...a.order,
        total: a.order.totalAmount,
      },
    }));
    earningsToday = todayEarnings.reduce((s, e) => s + e.amount + e.incentive, 0);
  } catch {
    // ignore DB errors
  }

  // Also include fallback store assignments if any
  const store = getFallbackStore();
  const matchedRider = store.riders.find(
    (r) => r.id === riderId || r.riderCode === riderCode || r.userId === user.id
  );
  const targetRiderId = matchedRider?.id || riderId;
  const memMapped = store.assignments
    .filter((a) => a.riderId === targetRiderId)
    .map((a) => {
      const order = store.orders.find((o) => o.id === a.orderId);
      if (!order) return null;
      return {
        ...a,
        order: {
          ...order,
          total: order.totalAmount,
        },
      };
    })
    .filter(Boolean) as any[];

  if (earningsToday === 0) {
    earningsToday = store.earnings
      .filter((e) => e.riderId === targetRiderId)
      .reduce((s, e) => s + e.amount + e.incentive, 0);
  }

  // Merge S3 + DB + Memory (S3 takes precedence for latest serverless updates)
  const mergedMap = new Map<string, any>();
  for (const item of [...memMapped, ...dbMapped, ...s3Mapped]) {
    const key = item.order?.orderNumber || item.orderId || item.id;
    mergedMap.set(key, item);
  }
  const allAssignments = Array.from(mergedMap.values());

  const activeOrders = allAssignments
    .filter((a) => ACTIVE_STATUSES.includes(a.status))
    .map((a) => sanitizeAssignmentForRider(a));
  const completedCount = allAssignments.filter((a) => a.status === "DELIVERED").length;
  const cancelledCount = allAssignments.filter((a) =>
    ["FAILED", "CANCELLED"].includes(a.status)
  ).length;
  const onTheWayCount = allAssignments.filter((a) =>
    ["PICKED_UP", "ON_THE_WAY", "OUT_FOR_DELIVERY", "READY_FOR_PICKUP"].includes(a.status)
  ).length;

  return NextResponse.json(
    {
      rider: {
        ...user.riderProfile,
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
      },
      stats: {
        todaysOrders: allAssignments.length,
        completed: completedCount,
        onTheWay: onTheWayCount,
        cancelled: cancelledCount,
        todaysEarnings: earningsToday,
      },
      activeOrders,
    },
    { headers: NO_CACHE }
  );
}

export async function PATCH(req: NextRequest) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  await updateS3Rider(user.riderProfile.id, (r) => ({
    ...r,
    ...(typeof body.isOnline === "boolean" ? { isOnline: body.isOnline } : {}),
    ...(typeof body.currentLat === "number" && typeof body.currentLng === "number"
      ? {
          currentLat: body.currentLat,
          currentLng: body.currentLng,
          lastLocationAt: new Date().toISOString(),
        }
      : {}),
  })).catch(() => null);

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
    return NextResponse.json({ riderProfile: updated }, { headers: NO_CACHE });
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
    return NextResponse.json(
      { riderProfile: rider || user.riderProfile },
      { headers: NO_CACHE }
    );
  }
}
