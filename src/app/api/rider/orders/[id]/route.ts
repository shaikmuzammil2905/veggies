import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const getFallback = () => {
    const store = getFallbackStore();
    const asg = store.assignments.find((a) => {
      const ord = store.orders.find((o) => o.id === a.orderId);
      return a.id === id || a.orderId === id || ord?.orderNumber === id;
    });
    if (!asg) return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    const ord = store.orders.find((o) => o.id === asg.orderId)!;
    return NextResponse.json({
      assignment: {
        ...asg,
        order: { ...ord, total: ord.totalAmount },
      },
    });
  };

  try {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        riderId: user.riderProfile.id,
        OR: [{ id }, { orderId: id }, { order: { orderNumber: id } }],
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

    if (!assignment) return getFallback();

    return NextResponse.json({
      assignment: {
        ...assignment,
        order: { ...assignment.order, total: assignment.order.totalAmount },
      },
    });
  } catch {
    return getFallback();
  }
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
    return NextResponse.json({ error: "Rider account is not approved." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const nextStatus = String(body.status || "");

  const patchFallback = () => {
    const store = getFallbackStore();
    const asg = store.assignments.find((a) => {
      const ord = store.orders.find((o) => o.id === a.orderId);
      return a.id === id || a.orderId === id || ord?.orderNumber === id;
    });
    if (!asg) return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    const ord = store.orders.find((o) => o.id === asg.orderId)!;

    if (nextStatus === "DELIVERED" && asg.deliveryOtp && String(body.deliveryOtp || "").trim() !== asg.deliveryOtp) {
      return NextResponse.json(
        { error: "Invalid Delivery OTP. Please verify with the customer." },
        { status: 400 }
      );
    }

    asg.status = nextStatus;
    if (nextStatus === "PICKED_UP") {
      asg.qrVerified = true;
      asg.pickedUpAt = new Date().toISOString();
    }
    if (nextStatus === "DELIVERED") {
      asg.deliveredAt = new Date().toISOString();
      ord.status = "DELIVERED";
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
    } else if (nextStatus === "PICKED_UP" || nextStatus === "ON_THE_WAY") {
      ord.status = "OUT_FOR_DELIVERY";
    }
    if (body.failureReason) asg.failureReason = body.failureReason;
    if (body.remarks) asg.remarks = body.remarks;

    return NextResponse.json({
      assignment: { ...asg, order: { ...ord, total: ord.totalAmount } },
    });
  };

  try {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        riderId: user.riderProfile.id,
        OR: [{ id }, { orderId: id }, { order: { orderNumber: id } }],
      },
      include: { order: true },
    });

    if (!assignment) return patchFallback();

    if (nextStatus === "PICKED_UP") {
      const qrCode = String(body.qrCode || "").trim();
      if (qrCode && qrCode !== assignment.order.orderNumber && qrCode !== `PK-${assignment.order.orderNumber.slice(-4)}`) {
        return NextResponse.json(
          { error: `QR mismatch! Expected ${assignment.order.orderNumber}.` },
          { status: 400 }
        );
      }
    }

    if (nextStatus === "DELIVERED") {
      const otp = String(body.deliveryOtp || "").trim();
      if (assignment.deliveryOtp && otp !== assignment.deliveryOtp) {
        return NextResponse.json(
          { error: "Invalid Delivery OTP. Please verify with the customer." },
          { status: 400 }
        );
      }
    }

    if (nextStatus === "FAILED" && !String(body.remarks || "").trim()) {
      return NextResponse.json(
        { error: "Please provide remarks for failed delivery." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updAssign = await tx.riderAssignment.update({
        where: { id: assignment.id },
        data: {
          status: nextStatus,
          qrVerified: nextStatus === "PICKED_UP" ? true : assignment.qrVerified,
          pickedUpAt: nextStatus === "PICKED_UP" ? new Date() : assignment.pickedUpAt,
          deliveredAt: nextStatus === "DELIVERED" ? new Date() : assignment.deliveredAt,
          failureReason: body.failureReason ?? assignment.failureReason,
          remarks: body.remarks ?? assignment.remarks,
        },
        include: {
          order: { include: { items: true, user: { select: { name: true, mobile: true } } } },
        },
      });

      const orderStatusMap: Record<string, string> = {
        REACHED_PICKUP: "PACKED",
        PICKED_UP: "OUT_FOR_DELIVERY",
        ON_THE_WAY: "OUT_FOR_DELIVERY",
        DELIVERED: "DELIVERED",
      };

      const mappedOrderStatus = orderStatusMap[nextStatus];
      if (mappedOrderStatus) {
        await tx.order.update({
          where: { id: assignment.orderId },
          data: {
            status: mappedOrderStatus,
            ...(nextStatus === "DELIVERED" ? { paymentStatus: "PAID" } : {}),
          },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: assignment.orderId,
            status: mappedOrderStatus,
            note:
              nextStatus === "DELIVERED"
                ? `Delivered by ${user.name}`
                : nextStatus === "ON_THE_WAY"
                ? `Rider ${user.name} is on the way`
                : `Updated by rider (${nextStatus.replaceAll("_", " ")})`,
            updatedBy: `RIDER:${user.name}`,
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
          title: `Rider Update · ${assignment.order.orderNumber}`,
          message: `${user.name} marked ${assignment.order.orderNumber} as ${nextStatus.replaceAll("_", " ")}.`,
          link: "/admin/riders",
        },
      });

      return updAssign;
    });

    return NextResponse.json({
      assignment: {
        ...updated,
        order: { ...updated.order, total: updated.order.totalAmount },
      },
    });
  } catch {
    return patchFallback();
  }
}
