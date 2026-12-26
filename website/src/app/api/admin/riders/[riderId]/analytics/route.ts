import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { readS3Riders } from "@/lib/s3-riders";
import { readS3Orders } from "@/lib/s3-orders";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ riderId: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { riderId } = await context.params;
  const range = req.nextUrl.searchParams.get("range") || "all"; // today | yesterday | week | month | custom | all
  const startParam = req.nextUrl.searchParams.get("startDate");
  const endParam = req.nextUrl.searchParams.get("endDate");

  const [s3Riders, s3Orders] = await Promise.all([
    readS3Riders().catch(() => []),
    readS3Orders().catch(() => []),
  ]);

  let partner: Record<string, unknown> | null = null;
  let riderCode = "";
  let riderUserId = "";

  try {
    const dbRider = await prisma.riderProfile.findFirst({
      where: { OR: [{ id: riderId }, { userId: riderId }, { riderCode: riderId }] },
      include: {
        user: { select: { id: true, name: true, mobile: true, email: true, avatar: true } },
        earnings: true,
      },
    });
    if (dbRider) {
      partner = dbRider as unknown as Record<string, unknown>;
      riderCode = dbRider.riderCode;
      riderUserId = dbRider.userId;
    }
  } catch {
    // ignore
  }

  const s3Rider = s3Riders.find(
    (r) => r.id === riderId || r.userId === riderId || r.riderCode === riderId
  );
  if (!partner && s3Rider) {
    partner = s3Rider as unknown as Record<string, unknown>;
    riderCode = s3Rider.riderCode;
    riderUserId = s3Rider.userId;
  }

  if (!partner) {
    return NextResponse.json({ error: "Delivery partner not found" }, { status: 404 });
  }

  // Gather all orders assigned to this partner from S3 & DB
  const matchedOrders = s3Orders.filter(
    (o) =>
      o.driverPartnerId === riderId ||
      o.driverPartnerId === riderUserId ||
      o.riderAssignment?.riderId === riderId ||
      (riderCode && o.riderAssignment?.rider?.riderCode === riderCode)
  );

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
  const startOfWeek = new Date(startOfToday.getTime() - 7 * 86400000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const completed = matchedOrders.filter(
    (o) => o.status === "DELIVERED" || o.assignmentStatus === "DELIVERED"
  );
  const accepted = matchedOrders.filter((o) =>
    ["ACCEPTED", "PICKED_UP", "ON_THE_WAY", "OUT_FOR_DELIVERY", "DELIVERED"].includes(
      String(o.assignmentStatus || o.status).toUpperCase()
    )
  );
  const pending = matchedOrders.filter(
    (o) =>
      !["DELIVERED", "CANCELLED", "FAILED"].includes(
        String(o.assignmentStatus || o.status).toUpperCase()
      )
  );
  const cancelled = matchedOrders.filter((o) =>
    ["CANCELLED", "FAILED"].includes(String(o.assignmentStatus || o.status).toUpperCase())
  );

  const todayCompleted = completed.filter(
    (o) => new Date(o.riderAssignment?.deliveredAt || o.createdAt) >= startOfToday
  ).length;
  const weekCompleted = completed.filter(
    (o) => new Date(o.riderAssignment?.deliveredAt || o.createdAt) >= startOfWeek
  ).length;
  const monthCompleted = completed.filter(
    (o) => new Date(o.riderAssignment?.deliveredAt || o.createdAt) >= startOfMonth
  ).length;

  // Apply date filter to history list
  const filteredHistory = matchedOrders.filter((o) => {
    const dt = new Date(o.assignedAt || o.createdAt);
    if (range === "today") return dt >= startOfToday;
    if (range === "yesterday") return dt >= startOfYesterday && dt < startOfToday;
    if (range === "week") return dt >= startOfWeek;
    if (range === "month") return dt >= startOfMonth;
    if (range === "custom" && startParam && endParam) {
      const s = new Date(startParam);
      const e = new Date(endParam);
      e.setHours(23, 59, 59, 999);
      return dt >= s && dt <= e;
    }
    return true;
  });

  const history = filteredHistory.map((o) => {
    const assignedAt = o.assignedAt || o.riderAssignment?.assignedAt || o.createdAt;
    const deliveredAt = o.riderAssignment?.deliveredAt || null;
    const durationMinutes =
      assignedAt && deliveredAt
        ? Math.max(
            1,
            Math.round((new Date(deliveredAt).getTime() - new Date(assignedAt).getTime()) / 60000)
          )
        : null;
    const partnerPayout = o.buyerAccountType === "B2B" ? 100 : 80;
    return {
      orderId: o.id,
      orderNumber: o.orderNumber,
      customerName: o.user?.businessProfile?.businessName || o.user?.name || "Customer",
      buyerAccountType: o.buyerAccountType,
      pickupAddress: o.riderAssignment?.pickupLocation || "The Veggies Hub, Miyapur, Hyderabad",
      deliveryAddress: o.addressSnapshot,
      deliveryLat: o.deliveryLat ?? null,
      deliveryLng: o.deliveryLng ?? null,
      assignedAt,
      deliveredAt,
      durationMinutes,
      status: o.assignmentStatus || o.status,
      // Admin-only financial details
      orderAmount: o.totalAmount,
      deliveryCharge: o.deliveryCharge,
      partnerPayout,
    };
  });

  return NextResponse.json(
    {
      partner,
      stats: {
        totalAssigned: matchedOrders.length,
        totalAccepted: accepted.length,
        totalCompleted: completed.length,
        pending: pending.length,
        cancelled: cancelled.length,
        todayCompleted,
        weekCompleted,
        monthCompleted,
        activeDelivery: pending[0]
          ? {
              orderNumber: pending[0].orderNumber,
              customerName: pending[0].user?.name || "Customer",
              status: pending[0].assignmentStatus || pending[0].status,
            }
          : null,
      },
      history,
    },
    { headers: NO_CACHE }
  );
}
