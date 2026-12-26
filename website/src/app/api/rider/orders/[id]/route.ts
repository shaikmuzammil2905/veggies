import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Orders, updateS3Order, type S3OrderRecord } from "@/lib/s3-orders";
import { sendExpoPushToUsers } from "@/lib/expo-push";
import { sanitizeAssignmentForRider } from "@/lib/rider-redaction";

export const dynamic = "force-dynamic";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

const ORDER_STATUS_MAP: Record<string, string> = {
  ACCEPTED: "CONFIRMED",
  PREPARING: "PROCESSING",
  READY_FOR_PICKUP: "PACKED",
  REACHED_PICKUP: "PACKED",
  PICKED_UP: "OUT_FOR_DELIVERY",
  ON_THE_WAY: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  DELIVERED: "DELIVERED",
  FAILED: "CANCELLED",
  CANCELLED: "CANCELLED",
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

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const cleanId = decodeURIComponent(id).replace(/^#/, "").trim();
  const riderId = user.riderProfile.id;
  const riderCode = user.riderProfile.riderCode;

  // Check S3 first
  const s3Orders = await readS3Orders().catch(() => [] as S3OrderRecord[]);
  const s3Match = s3Orders.find(
    (o) =>
      isOrderForRider(o, riderId, user.id, riderCode) &&
      (o.id === cleanId || o.orderNumber === cleanId || o.riderAssignment?.id === cleanId)
  );
  if (s3Match) {
    return NextResponse.json(
      { assignment: sanitizeAssignmentForRider(mapS3OrderToAssignment(s3Match, riderId)) },
      { headers: NO_CACHE }
    );
  }

  try {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        riderId,
        OR: [{ id: cleanId }, { orderId: cleanId }, { order: { orderNumber: cleanId } }],
      },
      include: {
        order: {
          include: {
            items: true,
            user: { select: { name: true, mobile: true, accountType: true } },
            statusHistory: { orderBy: { createdAt: "asc" } },
          },
        },
      },
    });

    if (assignment) {
      return NextResponse.json(
        {
          assignment: {
            ...assignment,
            order: { ...assignment.order, total: assignment.order.totalAmount },
          },
        },
        { headers: NO_CACHE }
      );
    }
  } catch {
    // fallback below
  }

  const store = getFallbackStore();
  const matchedRider = store.riders.find(
    (r) => r.id === riderId || r.riderCode === riderCode || r.userId === user.id
  );
  const targetRiderId = matchedRider?.id || riderId;
  const asg = store.assignments.find((a) => {
    if (a.riderId !== targetRiderId) return false;
    const ord = store.orders.find((o) => o.id === a.orderId);
    return a.id === cleanId || a.orderId === cleanId || ord?.orderNumber === cleanId;
  });
  if (!asg) return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  const ord = store.orders.find((o) => o.id === asg.orderId)!;
  return NextResponse.json(
    {
      assignment: {
        ...asg,
        order: { ...ord, total: ord.totalAmount },
      },
    },
    { headers: NO_CACHE }
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.riderProfile.approvalStatus !== "APPROVED") {
    return NextResponse.json({ error: "Partner account is inactive." }, { status: 403 });
  }

  const { id } = await context.params;
  const cleanId = decodeURIComponent(id).replace(/^#/, "").trim();
  const body = await req.json();
  const nextStatus = String(body.status || "").toUpperCase();
  const riderId = user.riderProfile.id;
  const riderCode = user.riderProfile.riderCode;

  if ((nextStatus === "FAILED" || nextStatus === "CANCELLED") && !String(body.remarks || "").trim()) {
    return NextResponse.json(
      { error: "Please provide remarks for failed delivery." },
      { status: 400 }
    );
  }

  // Try updating S3 order
  const s3Orders = await readS3Orders().catch(() => [] as S3OrderRecord[]);
  const s3Match = s3Orders.find(
    (o) =>
      isOrderForRider(o, riderId, user.id, riderCode) &&
      (o.id === cleanId || o.orderNumber === cleanId || o.riderAssignment?.id === cleanId)
  );

  if (s3Match) {
    if (nextStatus === "DELIVERED" && s3Match.status === "DELIVERED") {
      return NextResponse.json(
        { error: "This order has already been marked as delivered." },
        { status: 400 }
      );
    }
    if (
      nextStatus === "DELIVERED" &&
      body.deliveryOtp &&
      s3Match.riderAssignment?.deliveryOtp &&
      String(body.deliveryOtp).trim() !== s3Match.riderAssignment.deliveryOtp
    ) {
      return NextResponse.json(
        { error: "Invalid Delivery OTP. Please verify with the customer." },
        { status: 400 }
      );
    }

    const mappedOrderStatus = ORDER_STATUS_MAP[nextStatus] || s3Match.status;
    const nowIso = new Date().toISOString();

    const updatedS3 = await updateS3Order(s3Match.id, (ord) => ({
      ...ord,
      status: mappedOrderStatus,
      assignmentStatus: nextStatus,
      updatedAt: nowIso,
      ...(nextStatus === "DELIVERED" ? { paymentStatus: "PAID" } : {}),
      riderAssignment: {
        id: ord.riderAssignment?.id || `asg-${ord.id}`,
        riderId: ord.driverPartnerId || riderId,
        status: nextStatus,
        deliveryOtp: ord.riderAssignment?.deliveryOtp || "1234",
        assignedAt: ord.assignedAt || ord.riderAssignment?.assignedAt || ord.createdAt,
        rider: ord.riderAssignment?.rider || {
          id: riderId,
          riderCode,
          vehicleNumber: user.riderProfile?.vehicleNumber || "",
          user: { name: user.name, mobile: user.mobile || "" },
        },
      },
    }));

    // Notify customer
    if (s3Match.userId) {
      const niceStatus = mappedOrderStatus.replaceAll("_", " ");
      try {
        await prisma.notification.create({
          data: {
            userId: s3Match.userId,
            type: "ORDER",
            title: `Order ${niceStatus} · ${s3Match.orderNumber}`,
            message: `Your order ${s3Match.orderNumber} is now ${niceStatus} (updated by ${user.name}).`,
            link: `/orders/${encodeURIComponent(s3Match.orderNumber)}`,
          },
        });
      } catch {
        // ignore
      }
      await sendExpoPushToUsers({
        userIds: [s3Match.userId],
        title: `Order ${niceStatus} · ${s3Match.orderNumber}`,
        body: `Your order ${s3Match.orderNumber} is now ${niceStatus}.`,
        data: { orderId: s3Match.orderNumber, status: mappedOrderStatus, type: "ORDER_STATUS" },
      }).catch(() => {});
    }

    // Best-effort sync to Prisma if also present there
    try {
      const dbAsg = await prisma.riderAssignment.findFirst({
        where: {
          riderId,
          OR: [{ id: cleanId }, { orderId: s3Match.id }, { order: { orderNumber: s3Match.orderNumber } }],
        },
      });
      if (dbAsg) {
        await prisma.riderAssignment.update({
          where: { id: dbAsg.id },
          data: { status: nextStatus },
        });
        await prisma.order.update({
          where: { id: dbAsg.orderId },
          data: {
            status: mappedOrderStatus as any,
            ...(nextStatus === "DELIVERED" ? { paymentStatus: "PAID" } : {}),
          },
        });
      }
    } catch {
      // ignore
    }

    return NextResponse.json(
      { assignment: mapS3OrderToAssignment(updatedS3 || s3Match, riderId) },
      { headers: NO_CACHE }
    );
  }

  // Try Prisma
  try {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        riderId,
        OR: [{ id: cleanId }, { orderId: cleanId }, { order: { orderNumber: cleanId } }],
      },
      include: { order: true },
    });

    if (assignment) {
      if (nextStatus === "DELIVERED" && body.deliveryOtp && assignment.deliveryOtp) {
        const otp = String(body.deliveryOtp).trim();
        if (otp !== assignment.deliveryOtp) {
          return NextResponse.json(
            { error: "Invalid Delivery OTP. Please verify with the customer." },
            { status: 400 }
          );
        }
      }

      const updated = await prisma.$transaction(async (tx) => {
        const updAssign = await tx.riderAssignment.update({
          where: { id: assignment.id },
          data: {
            status: nextStatus,
            qrVerified:
              nextStatus === "PICKED_UP" || nextStatus === "READY_FOR_PICKUP"
                ? true
                : assignment.qrVerified,
            pickedUpAt:
              nextStatus === "PICKED_UP" || nextStatus === "READY_FOR_PICKUP"
                ? new Date()
                : assignment.pickedUpAt,
            deliveredAt: nextStatus === "DELIVERED" ? new Date() : assignment.deliveredAt,
            failureReason: body.failureReason ?? assignment.failureReason,
            remarks: body.remarks ?? assignment.remarks,
          },
          include: {
            order: { include: { items: true, user: { select: { name: true, mobile: true } } } },
          },
        });

        const mappedOrderStatus = ORDER_STATUS_MAP[nextStatus];
        if (mappedOrderStatus) {
          await tx.order.update({
            where: { id: assignment.orderId },
            data: {
              status: mappedOrderStatus as any,
              ...(nextStatus === "DELIVERED" ? { paymentStatus: "PAID" } : {}),
            },
          });
          await tx.orderStatusHistory.create({
            data: {
              orderId: assignment.orderId,
              status: mappedOrderStatus as any,
              note: `Updated by Partner ${user.name}: ${nextStatus.replaceAll("_", " ")}`,
              updatedBy: `PARTNER:${user.name}`,
            },
          });
        }

        if (nextStatus === "DELIVERED") {
          await tx.riderEarning.create({
            data: {
              riderId: user.riderProfile!.id,
              orderId: assignment.orderId,
              orderNumber: assignment.order.orderNumber,
              amount: 65,
              incentive: assignment.order.buyerAccountType === "B2B" ? 35 : 15,
              settlementStatus: "PENDING",
            },
          });
        }

        await tx.notification.create({
          data: {
            forAdmin: true,
            type: "ORDER",
            title: `Partner Update · ${assignment.order.orderNumber}`,
            message: `${user.name} marked ${assignment.order.orderNumber} as ${nextStatus.replaceAll("_", " ")}.`,
            link: "/admin/orders",
          },
        });

        if (assignment.order.userId) {
          await tx.notification.create({
            data: {
              userId: assignment.order.userId,
              type: "ORDER",
              title: `Order Update · ${assignment.order.orderNumber}`,
              message: `Your order ${assignment.order.orderNumber} is now ${nextStatus.replaceAll("_", " ")}.`,
              link: `/orders/${encodeURIComponent(assignment.order.orderNumber)}`,
            },
          });
        }

        return updAssign;
      });

      return NextResponse.json(
        {
          assignment: {
            ...updated,
            order: { ...updated.order, total: updated.order.totalAmount },
          },
        },
        { headers: NO_CACHE }
      );
    }
  } catch {
    // fallback below
  }

  // Fallback memory store
  const store = getFallbackStore();
  const matchedRider = store.riders.find(
    (r) => r.id === riderId || r.riderCode === riderCode || r.userId === user.id
  );
  const targetRiderId = matchedRider?.id || riderId;
  const asg = store.assignments.find((a) => {
    if (a.riderId !== targetRiderId) return false;
    const ord = store.orders.find((o) => o.id === a.orderId);
    return a.id === cleanId || a.orderId === cleanId || ord?.orderNumber === cleanId;
  });
  if (!asg) return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  const ord = store.orders.find((o) => o.id === asg.orderId)!;

  if (
    nextStatus === "DELIVERED" &&
    body.deliveryOtp &&
    asg.deliveryOtp &&
    String(body.deliveryOtp).trim() !== asg.deliveryOtp
  ) {
    return NextResponse.json(
      { error: "Invalid Delivery OTP. Please verify with the customer." },
      { status: 400 }
    );
  }

  asg.status = nextStatus;
  if (nextStatus === "PICKED_UP" || nextStatus === "READY_FOR_PICKUP") {
    asg.qrVerified = true;
    asg.pickedUpAt = new Date().toISOString();
  }
  if (nextStatus === "DELIVERED") {
    asg.deliveredAt = new Date().toISOString();
    ord.paymentStatus = "PAID";
    store.earnings.unshift({
      id: `earn-${Date.now()}`,
      riderId: asg.riderId,
      orderId: ord.id,
      orderNumber: ord.orderNumber,
      amount: 65,
      incentive: ord.buyerAccountType === "B2B" ? 35 : 15,
      settlementStatus: "PENDING",
      createdAt: new Date().toISOString(),
    });
  }
  if (ORDER_STATUS_MAP[nextStatus]) {
    ord.status = ORDER_STATUS_MAP[nextStatus];
  }
  if (body.failureReason) asg.failureReason = body.failureReason;
  if (body.remarks) asg.remarks = body.remarks;

  return NextResponse.json(
    { assignment: { ...asg, order: { ...ord, total: ord.totalAmount } } },
    { headers: NO_CACHE }
  );
}
