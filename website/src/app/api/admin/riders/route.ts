import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireAdminOrStaff } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export async function GET() {
  const admin = await requireAdminOrStaff();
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
  if (!riderId) return NextResponse.json({ error: "Partner ID required." }, { status: 400 });

  const patchFallback = () => {
    const store = getFallbackStore();
    const rider = store.riders.find((r) => r.id === riderId);
    if (!rider) return NextResponse.json({ error: "Partner not found." }, { status: 404 });
    if (body.approvalStatus) rider.approvalStatus = body.approvalStatus;
    if (typeof body.isOnline === "boolean") rider.isOnline = body.isOnline;
    if (body.name) rider.user.name = String(body.name).trim();
    if (body.mobile) rider.user.mobile = String(body.mobile).trim();
    if (body.email !== undefined) rider.user.email = body.email ? String(body.email).trim() : null;
    if (body.vehicleType) rider.vehicleType = String(body.vehicleType).trim();
    if (body.vehicleNumber) rider.vehicleNumber = String(body.vehicleNumber).trim().toUpperCase();
    if (body.newPassword) rider.passwordPlain = String(body.newPassword);
    return NextResponse.json({ rider });
  };

  try {
    const existing = await prisma.riderProfile.findUnique({
      where: { id: riderId },
      include: { user: true },
    });
    if (!existing) return patchFallback();

    if (body.name || body.mobile || body.email !== undefined || body.newPassword) {
      const passwordHash = body.newPassword
        ? await bcrypt.hash(String(body.newPassword), 10)
        : undefined;
      await prisma.user.update({
        where: { id: existing.userId },
        data: {
          ...(body.name ? { name: String(body.name).trim() } : {}),
          ...(body.mobile ? { mobile: String(body.mobile).trim() } : {}),
          ...(body.email !== undefined ? { email: body.email ? String(body.email).trim().toLowerCase() : null } : {}),
          ...(passwordHash ? { passwordHash } : {}),
        },
      });
    }

    const updated = await prisma.riderProfile.update({
      where: { id: riderId },
      data: {
        ...(body.approvalStatus ? { approvalStatus: body.approvalStatus } : {}),
        ...(typeof body.isOnline === "boolean" ? { isOnline: body.isOnline } : {}),
        ...(body.vehicleType ? { vehicleType: String(body.vehicleType).trim() } : {}),
        ...(body.vehicleNumber ? { vehicleNumber: String(body.vehicleNumber).trim().toUpperCase() } : {}),
      },
      include: { user: true },
    });
    return NextResponse.json({ rider: updated });
  } catch {
    return patchFallback();
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();

  // 1. Create Partner
  if (body.action === "CREATE_PARTNER") {
    const name = String(body.name || "").trim();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    const mobile = String(body.mobile || "").replace(/\D/g, "").slice(-10);
    const email = body.email ? String(body.email).trim().toLowerCase() : null;
    const vehicleType = String(body.vehicleType || "Bike").trim();
    const vehicleNumber = String(body.vehicleNumber || "TS09VEG01").trim().toUpperCase();
    const approvalStatus = body.status === "INACTIVE" ? "SUSPENDED" : "APPROVED";

    if (!name || !username || !password || mobile.length !== 10) {
      return NextResponse.json(
        { error: "Name, username, password, and 10-digit mobile are required." },
        { status: 400 }
      );
    }

    const riderCode = username.toUpperCase();

    try {
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          name,
          mobile,
          email,
          passwordHash,
          accountType: "B2C",
          role: "RIDER",
          businessStatus: "NONE",
          riderProfile: {
            create: {
              riderCode,
              approvalStatus,
              isOnline: false,
              vehicleType,
              vehicleNumber,
            },
          },
        },
        include: { riderProfile: true },
      });
      return NextResponse.json({
        ok: true,
        partner: user.riderProfile,
        credentials: { username: riderCode, mobile, password },
      });
    } catch {
      const store = getFallbackStore();
      const id = `rp-${Date.now()}`;
      const userId = `partner-${Date.now()}`;
      const newPartner = {
        id,
        userId,
        riderCode,
        username: username.toLowerCase(),
        passwordPlain: password,
        approvalStatus: approvalStatus as "APPROVED" | "SUSPENDED",
        isOnline: false,
        vehicleType,
        vehicleNumber,
        vehicleModel: null,
        licenseNumber: null,
        upiId: null,
        currentLat: null,
        currentLng: null,
        lastLocationAt: null,
        user: {
          id: userId,
          name,
          mobile,
          email,
          isBlocked: false,
        },
        assignments: [],
        earnings: [],
      };
      store.riders.unshift(newPartner);
      return NextResponse.json({
        ok: true,
        partner: newPartner,
        credentials: { username: riderCode, mobile, password },
      });
    }
  }

  // 2. Assign / Reassign Order to Partner
  const orderId = String(body.orderId || "");
  const riderId = String(body.riderId || "");

  if (!orderId || !riderId) {
    return NextResponse.json({ error: "Order ID and Partner ID are required." }, { status: 400 });
  }

  try {
    const rider = await prisma.riderProfile.findUnique({
      where: { id: riderId },
      include: { user: true },
    });
    if (!rider || rider.approvalStatus !== "APPROVED" || rider.user.isBlocked) {
      return NextResponse.json(
        { error: "Cannot assign order to an inactive or blocked partner." },
        { status: 400 }
      );
    }

    const existing = await prisma.riderAssignment.findUnique({ where: { orderId } });
    if (existing) {
      const reassigned = await prisma.riderAssignment.update({
        where: { orderId },
        data: { riderId, status: "ASSIGNED", assignedAt: new Date() },
      });
      return NextResponse.json({ assignment: reassigned });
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
        { error: "Cannot assign order to an inactive or blocked partner." },
        { status: 400 }
      );
    }
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const existing = store.assignments.find((a) => a.orderId === orderId);
    if (existing) {
      existing.riderId = riderId;
      existing.status = "ASSIGNED";
      existing.assignedAt = new Date().toISOString();
      return NextResponse.json({ assignment: existing });
    }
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
