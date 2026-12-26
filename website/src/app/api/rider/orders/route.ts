import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Orders, type S3OrderRecord } from "@/lib/s3-orders";
import { sanitizeAssignmentForRider } from "@/lib/rider-redaction";

export const dynamic = "force-dynamic";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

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

export async function GET(req: NextRequest) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const riderId = user.riderProfile.id;
  const riderCode = user.riderProfile.riderCode;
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

  const s3Orders = await readS3Orders().catch(() => [] as S3OrderRecord[]);
  const s3Mapped = s3Orders
    .filter((o) => isOrderForRider(o, riderId, user.id, riderCode))
    .map((o) => mapS3OrderToAssignment(o, riderId));

  let dbMapped: any[] = [];
  try {
    const assignments = await prisma.riderAssignment.findMany({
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
    });
    dbMapped = assignments.map((a) => ({
      ...a,
      order: { ...a.order, total: a.order.totalAmount },
    }));
  } catch {
    // ignore DB errors
  }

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
        order: { ...order, total: order.totalAmount },
      };
    })
    .filter(Boolean) as any[];

  const mergedMap = new Map<string, any>();
  for (const item of [...memMapped, ...dbMapped, ...s3Mapped]) {
    const key = item.order?.orderNumber || item.orderId || item.id;
    mergedMap.set(key, item);
  }

  return NextResponse.json(
    {
      assignments: applyFilter(Array.from(mergedMap.values())).map((a) =>
        sanitizeAssignmentForRider(a)
      ),
    },
    { headers: NO_CACHE }
  );
}
