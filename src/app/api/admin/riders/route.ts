import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const getFallback = () => {
    const store = getFallbackStore();
    const assignedIds = new Set(store.assignments.map((a) => a.orderId));
    const unassignedOrders = store.orders
      .filter(
        (o) =>
          !assignedIds.has(o.id) &&
          ["PLACED", "CONFIRMED", "PROCESSING", "PACKED"].includes(o.status)
      )
      .map((o) => ({
        ...o,
        user: { name: o.user.name, mobile: o.user.mobile },
      }));
    return NextResponse.json({ riders: store.riders, unassignedOrders });
  };

  try {
    const riderCount = await prisma.riderProfile.count();
    if (riderCount === 0) return getFallback();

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
  } catch {
    return getFallback();
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const riderId = String(body.riderId || "");
  if (!riderId) return NextResponse.json({ error: "Rider ID required." }, { status: 400 });

  try {
    const updated = await prisma.riderProfile.update({
      where: { id: riderId },
      data: {
        ...(body.approvalStatus ? { approvalStatus: body.approvalStatus } : {}),
        ...(typeof body.isOnline === "boolean" ? { isOnline: body.isOnline } : {}),
      },
    });
    return NextResponse.json({ rider: updated });
  } catch {
    const store = getFallbackStore();
    const rider = store.riders.find((r) => r.id === riderId);
    if (!rider) return NextResponse.json({ error: "Rider not found." }, { status: 404 });
    if (body.approvalStatus) rider.approvalStatus = body.approvalStatus;
    if (typeof body.isOnline === "boolean") rider.isOnline = body.isOnline;
    return NextResponse.json({ rider });
  }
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

  try {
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
    });

    await prisma.order.update({
      where: { id: orderId },
      data: { status: "PACKED" },
    });

    return NextResponse.json({ assignment });
  } catch {
    const store = getFallbackStore();
    const rider = store.riders.find((r) => r.id === riderId);
    if (!rider || rider.approvalStatus !== "APPROVED") {
      return NextResponse.json(
        { error: "Cannot assign order to unapproved or blocked rider." },
        { status: 400 }
      );
    }
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const newAsg = {
      id: `asg-${Date.now()}`,
      orderId,
      riderId,
      status: "ASSIGNED",
      pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
      pickupCode: `PK-${order.orderNumber.slice(-4)}`,
      deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
      qrVerified: false,
      failureReason: null,
      remarks: null,
      assignedAt: new Date().toISOString(),
      pickedUpAt: null,
      deliveredAt: null,
    };
    store.assignments.unshift(newAsg);
    rider.assignments.unshift({
      id: newAsg.id,
      status: "ASSIGNED",
      order: { orderNumber: order.orderNumber, totalAmount: order.totalAmount },
    });
    order.status = "PACKED";
    return NextResponse.json({ assignment: newAsg });
  }
}
