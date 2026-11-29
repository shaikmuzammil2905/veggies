import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [riders, unassignedOrders] = await Promise.all([
    prisma.riderProfile.findMany({
      include: {
        user: { select: { id: true, name: true, mobile: true, email: true, isBlocked: true } },
        assignments: {
          include: { order: { select: { orderNumber: true, totalAmount: true, status: true } } },
          orderBy: { assignedAt: "desc" },
        },
        earnings: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: {
        riderAssignment: null,
        status: { in: ["PLACED", "CONFIRMED", "PROCESSING", "PACKED"] },
      },
      include: { user: { select: { name: true, mobile: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ riders, unassignedOrders });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const riderId = String(body.riderId || "");
  if (!riderId) return NextResponse.json({ error: "Rider ID required." }, { status: 400 });

  const updated = await prisma.riderProfile.update({
    where: { id: riderId },
    data: {
      ...(body.approvalStatus ? { approvalStatus: body.approvalStatus } : {}),
      ...(typeof body.isOnline === "boolean" ? { isOnline: body.isOnline } : {}),
    },
  });

  return NextResponse.json({ rider: updated });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const orderId = String(body.orderId || "");
  const riderId = String(body.riderId || "");

  if (!orderId || !riderId) {
    return NextResponse.json({ error: "Order ID and Rider ID are required." }, { status: 400 });
  }

  const rider = await prisma.riderProfile.findUnique({
    where: { id: riderId },
    include: { user: true },
  });
  if (!rider || rider.approvalStatus !== "APPROVED" || rider.user.isBlocked) {
    return NextResponse.json(
      { error: "Cannot assign order to unapproved or blocked rider." },
      { status: 400 }
    );
  }

  const existing = await prisma.riderAssignment.findUnique({ where: { orderId } });
  if (existing) {
    return NextResponse.json(
      { error: "This order is already assigned to a rider." },
      { status: 409 }
    );
  }

  const deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
  const assignment = await prisma.riderAssignment.create({
    data: {
      orderId,
      riderId,
      status: "ASSIGNED",
      deliveryOtp,
    },
    include: { order: true },
  });

  await prisma.notification.create({
    data: {
      userId: rider.userId,
      forAdmin: false,
      type: "ORDER",
      title: `New Delivery Assigned: ${assignment.order.orderNumber}`,
      message: `Pickup from The Veggies Hub, Miyapur. Order value ₹${assignment.order.totalAmount}.`,
      link: `/rider/orders/${assignment.order.orderNumber}`,
    },
  });

  return NextResponse.json({ assignment });
}
