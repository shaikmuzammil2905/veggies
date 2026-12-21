import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminOrStaff } from "@/lib/auth";
import { readS3Riders } from "@/lib/s3-riders";
import { readS3Orders, updateS3Order } from "@/lib/s3-orders";
import { sendExpoPushToUsers } from "@/lib/expo-push";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const actor = await requireAdminOrStaff();
    if (!actor) {
      return NextResponse.json(
        { error: "Forbidden: Admin or Billing Staff login required." },
        { status: 403, headers: NO_CACHE }
      );
    }

    const { orderId } = await context.params;
    const rawId = decodeURIComponent(orderId).replace(/^#/, "").trim();
    const body = await req.json();
    const partnerId = String(body.partnerId || body.riderId || "").trim();

    if (!partnerId) {
      return NextResponse.json(
        { error: "partnerId is required" },
        { status: 400, headers: NO_CACHE }
      );
    }

    // Resolve partner from Prisma OR AWS S3 riders store
    const s3Riders = await readS3Riders().catch(() => []);
    const s3Partner = s3Riders.find(
      (r) => r.id === partnerId || r.riderCode === partnerId || r.userId === partnerId
    );
    const dbPartner = await prisma.riderProfile
      .findFirst({
        where: { OR: [{ id: partnerId }, { riderCode: partnerId }] },
        include: { user: true },
      })
      .catch(() => null);

    const partner = dbPartner
      ? {
          id: dbPartner.id,
          riderCode: dbPartner.riderCode,
          name: dbPartner.user.name,
          mobile: dbPartner.user.mobile,
          vehicleNumber: dbPartner.vehicleNumber,
          idNumberRef: dbPartner.aadhaarNumber
            ? `XXXX-XXXX-${dbPartner.aadhaarNumber.slice(-4)}`
            : null,
          isApproved: dbPartner.approvalStatus === "APPROVED" && !dbPartner.user.isBlocked,
        }
      : s3Partner
        ? {
            id: s3Partner.id,
            riderCode: s3Partner.riderCode,
            name: s3Partner.user.name,
            mobile: s3Partner.user.mobile,
            vehicleNumber: s3Partner.vehicleNumber,
            idNumberRef: s3Partner.idNumberRef || null,
            isApproved: s3Partner.approvalStatus === "APPROVED" && !s3Partner.user.isBlocked,
          }
        : null;

    if (!partner) {
      return NextResponse.json(
        { error: "Selected delivery partner not found." },
        { status: 404, headers: NO_CACHE }
      );
    }
    if (!partner.isApproved) {
      return NextResponse.json(
        { error: "Cannot assign order to an inactive or blocked partner." },
        { status: 400, headers: NO_CACHE }
      );
    }

    const assignedDriverName = String(body.partnerName || partner.name);
    const assignedDriverPhone = String(body.partnerPhone || partner.mobile);
    const assignedVehicleNumber = String(body.vehicleNumber || partner.vehicleNumber || "");
    const assignedIdRef = body.idNumberRef
      ? String(body.idNumberRef)
      : partner.idNumberRef;
    const deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
    const nowIso = new Date().toISOString();

    // Update in Prisma if order exists there
    let dbUpdatedOrder = null;
    try {
      const existingDbOrder = await prisma.order.findFirst({
        where: { OR: [{ id: rawId }, { orderNumber: rawId }] },
      });
      if (existingDbOrder && dbPartner) {
        await prisma.riderAssignment.upsert({
          where: { orderId: existingDbOrder.id },
          update: {
            riderId: dbPartner.id,
            status: "ASSIGNED",
            assignedAt: new Date(),
            deliveryOtp,
          },
          create: {
            orderId: existingDbOrder.id,
            riderId: dbPartner.id,
            status: "ASSIGNED",
            deliveryOtp,
          },
        });
        dbUpdatedOrder = await prisma.order.update({
          where: { id: existingDbOrder.id },
          data: {
            status: existingDbOrder.status === "PLACED" ? "PACKED" : existingDbOrder.status,
          },
          include: {
            items: true,
            riderAssignment: {
              include: {
                rider: { include: { user: { select: { name: true, mobile: true } } } },
              },
            },
          },
        });
        await prisma.notification
          .create({
            data: {
              userId: existingDbOrder.userId,
              forAdmin: false,
              type: "ORDER",
              title: `Delivery Partner Assigned (#${existingDbOrder.orderNumber})`,
              message: `${assignedDriverName} (${assignedVehicleNumber}) is assigned to deliver your order.`,
              link: `/track/${existingDbOrder.orderNumber}`,
            },
          })
          .catch(() => {});
        await sendExpoPushToUsers({
          userIds: [existingDbOrder.userId],
          title: `Delivery Partner Assigned (#${existingDbOrder.orderNumber})`,
          body: `${assignedDriverName} (${assignedVehicleNumber}) is assigned to deliver your order.`,
          data: {
            type: "ORDER",
            orderNumber: existingDbOrder.orderNumber,
            link: `/track/${existingDbOrder.orderNumber}`,
          },
        }).catch(() => {});
      }
    } catch {
      // continue to AWS S3 persistence
    }

    // Update atomically in AWS S3 orders/store.json
    const s3Updated = await updateS3Order(rawId, (o) => {
      const nextStatus = o.status === "PLACED" ? "PACKED" : o.status;
      return {
        ...o,
        status: nextStatus,
        driverPartnerId: partner.id,
        assignedDriverName,
        assignedDriverPhone,
        assignedVehicleNumber,
        assignedIdRef,
        assignmentStatus: "ASSIGNED",
        assignedAt: nowIso,
        riderAssignment: {
          id: o.riderAssignment?.id || `asg-${o.orderNumber}`,
          orderId: o.id,
          riderId: partner.id,
          status: "ASSIGNED",
          pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
          deliveryOtp,
          assignedAt: nowIso,
          rider: {
            id: partner.id,
            riderCode: partner.riderCode,
            vehicleNumber: assignedVehicleNumber,
            user: {
              name: assignedDriverName,
              mobile: assignedDriverPhone,
            },
          },
        },
        statusHistory: [
          ...(o.statusHistory || []),
          {
            id: `sh-${Date.now()}`,
            status: nextStatus,
            note: `Assigned to ${assignedDriverName} (${partner.riderCode} • ${assignedVehicleNumber})`,
            updatedBy: actor.name,
            createdAt: nowIso,
          },
        ],
      };
    }).catch(() => null);

    if (!dbUpdatedOrder && !s3Updated) {
      const allS3 = await readS3Orders().catch(() => []);
      console.warn("[assign] Order not found:", { rawId, s3Count: allS3.length });
      return NextResponse.json(
        { error: `Order not found for identifier: ${rawId}` },
        { status: 404, headers: NO_CACHE }
      );
    }

    return NextResponse.json(
      { success: true, order: s3Updated || dbUpdatedOrder },
      { status: 200, headers: NO_CACHE }
    );
  } catch (err) {
    console.error("Assign order error:", err);
    return NextResponse.json(
      { error: "Internal server error while assigning partner" },
      { status: 500, headers: NO_CACHE }
    );
  }
}
