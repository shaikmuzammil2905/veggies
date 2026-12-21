import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdminOrStaff } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { readS3Riders, upsertS3Rider, updateS3Rider, type S3RiderRecord } from "@/lib/s3-riders";
import { readS3Orders, updateS3Order } from "@/lib/s3-orders";
import { sendExpoPushToUsers } from "@/lib/expo-push";

export const dynamic = "force-dynamic";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET() {
  const admin = await requireAdminOrStaff();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [s3Riders, s3Orders] = await Promise.all([
    readS3Riders().catch(() => [] as S3RiderRecord[]),
    readS3Orders().catch(() => []),
  ]);

  let dbRiders: any[] = [];
  let dbUnassignedOrders: any[] = [];

  try {
    const riderCount = await prisma.riderProfile.count();
    if (riderCount > 0) {
      [dbRiders, dbUnassignedOrders] = await Promise.all([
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
    }
  } catch {
    // Fallback to S3 + memory store
  }

  // Merge S3 riders and DB riders (dedup by id or riderCode or mobile)
  const riderMap = new Map<string, any>();
  for (const r of dbRiders) {
    riderMap.set(r.id, {
      ...r,
      credentials: {
        username: r.riderCode || r.user?.mobile || "",
        mobile: r.user?.mobile || "",
        password: "",
      },
    });
  }

  for (const r of s3Riders) {
    const s3Assignments = s3Orders
      .filter(
        (o) =>
          o.driverPartnerId === r.id ||
          o.driverPartnerId === r.userId ||
          o.riderAssignment?.riderId === r.id ||
          o.riderAssignment?.rider?.riderCode === r.riderCode
      )
      .map((o) => ({
        id: o.riderAssignment?.id || `asg-${o.id}`,
        status: o.riderAssignment?.status || o.assignmentStatus || "ASSIGNED",
        order: {
          orderNumber: o.orderNumber,
          totalAmount: o.totalAmount,
          status: o.status,
        },
      }));

    const existing = riderMap.get(r.id);
    if (existing) {
      riderMap.set(r.id, {
        ...existing,
        credentials: {
          username: r.username || r.riderCode,
          mobile: r.user.mobile,
          password: r.passwordPlain || "",
        },
        assignments: existing.assignments?.length ? existing.assignments : s3Assignments,
      });
    } else {
      riderMap.set(r.id, {
        ...r,
        assignments: s3Assignments,
        credentials: {
          username: r.username || r.riderCode,
          mobile: r.user.mobile,
          password: r.passwordPlain || "",
        },
      });
    }
  }

  // Merge unassigned orders from S3 and DB
  const orderMap = new Map<string, any>();
  for (const o of dbUnassignedOrders) {
    orderMap.set(o.orderNumber || o.id, o);
  }
  for (const o of s3Orders) {
    const isUnassigned = !o.driverPartnerId && !o.riderAssignment;
    const isEligibleStatus = ["PLACED", "CONFIRMED", "PROCESSING", "PACKED"].includes(
      String(o.status || "").toUpperCase()
    );
    if (isUnassigned && isEligibleStatus && !orderMap.has(o.orderNumber || o.id)) {
      orderMap.set(o.orderNumber || o.id, {
        ...o,
        user: {
          name: o.user?.name || "Customer",
          mobile: o.user?.mobile || "",
        },
      });
    }
  }

  return NextResponse.json(
    {
      riders: Array.from(riderMap.values()),
      unassignedOrders: Array.from(orderMap.values()),
    },
    { headers: NO_CACHE }
  );
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminOrStaff();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const riderId = String(body.riderId || "");
  if (!riderId) return NextResponse.json({ error: "Partner ID required." }, { status: 400 });

  // Update S3 store
  const s3Updated = await updateS3Rider(riderId, (r) => ({
    ...r,
    ...(body.approvalStatus ? { approvalStatus: body.approvalStatus } : {}),
    ...(typeof body.isOnline === "boolean" ? { isOnline: body.isOnline } : {}),
    ...(body.vehicleType ? { vehicleType: String(body.vehicleType).trim() } : {}),
    ...(body.vehicleNumber ? { vehicleNumber: String(body.vehicleNumber).trim().toUpperCase() } : {}),
    ...(body.newPassword ? { passwordPlain: String(body.newPassword) } : {}),
    user: {
      ...r.user,
      ...(body.name ? { name: String(body.name).trim() } : {}),
      ...(body.mobile ? { mobile: String(body.mobile).trim() } : {}),
      ...(body.email !== undefined ? { email: body.email ? String(body.email).trim() : null } : {}),
    },
  })).catch(() => null);

  // Also update memory fallback
  const store = getFallbackStore();
  const memRider = store.riders.find((r) => r.id === riderId || r.userId === riderId);
  if (memRider) {
    if (body.approvalStatus) memRider.approvalStatus = body.approvalStatus;
    if (typeof body.isOnline === "boolean") memRider.isOnline = body.isOnline;
    if (body.name) memRider.user.name = String(body.name).trim();
    if (body.mobile) memRider.user.mobile = String(body.mobile).trim();
    if (body.email !== undefined) memRider.user.email = body.email ? String(body.email).trim() : null;
    if (body.vehicleType) memRider.vehicleType = String(body.vehicleType).trim();
    if (body.vehicleNumber) memRider.vehicleNumber = String(body.vehicleNumber).trim().toUpperCase();
    if (body.newPassword) memRider.passwordPlain = String(body.newPassword);
  }

  try {
    const existing = await prisma.riderProfile.findUnique({
      where: { id: riderId },
      include: { user: true },
    });
    if (existing) {
      if (body.name || body.mobile || body.email !== undefined || body.newPassword) {
        const passwordHash = body.newPassword
          ? await bcrypt.hash(String(body.newPassword), 10)
          : undefined;
        await prisma.user.update({
          where: { id: existing.userId },
          data: {
            ...(body.name ? { name: String(body.name).trim() } : {}),
            ...(body.mobile ? { mobile: String(body.mobile).trim() } : {}),
            ...(body.email !== undefined
              ? { email: body.email ? String(body.email).trim().toLowerCase() : null }
              : {}),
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
      return NextResponse.json({ rider: updated }, { headers: NO_CACHE });
    }
  } catch {
    // ignore DB errors if S3 updated
  }

  if (s3Updated) {
    return NextResponse.json({ rider: s3Updated }, { headers: NO_CACHE });
  }
  if (memRider) {
    return NextResponse.json({ rider: memRider }, { headers: NO_CACHE });
  }
  return NextResponse.json({ error: "Partner not found." }, { status: 404 });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminOrStaff();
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
    const nowIso = new Date().toISOString();
    let partnerId = `rp-${Date.now()}`;
    let userId = `partner-${Date.now()}`;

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
      if (user.riderProfile?.id) {
        partnerId = user.riderProfile.id;
        userId = user.id;
      }
    } catch {
      // Serverless SQLite may be read-only; persist to S3 below
    }

    const s3Partner: S3RiderRecord = {
      id: partnerId,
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
      idNumberRef: null,
      upiId: null,
      currentLat: null,
      currentLng: null,
      lastLocationAt: null,
      createdAt: nowIso,
      user: {
        id: userId,
        name,
        mobile,
        email,
        isBlocked: false,
      },
    };

    await upsertS3Rider(s3Partner).catch(() => {});

    const store = getFallbackStore();
    store.riders.unshift({
      ...s3Partner,
      vehicleModel: s3Partner.vehicleModel ?? null,
      licenseNumber: s3Partner.licenseNumber ?? null,
      upiId: s3Partner.upiId ?? null,
      currentLat: s3Partner.currentLat ?? null,
      currentLng: s3Partner.currentLng ?? null,
      lastLocationAt: s3Partner.lastLocationAt ?? null,
      user: {
        ...s3Partner.user,
        email: s3Partner.user.email ?? null,
      },
      assignments: [],
      earnings: [],
    });

    return NextResponse.json(
      {
        ok: true,
        partner: s3Partner,
        credentials: { username: riderCode, mobile, password },
      },
      { headers: NO_CACHE }
    );
  }

  // 2. Assign / Reassign Order to Partner
  const rawOrderId = String(body.orderId || "").replace(/^#/, "").trim();
  const riderId = String(body.riderId || "").trim();

  if (!rawOrderId || !riderId) {
    return NextResponse.json({ error: "Order ID and Partner ID are required." }, { status: 400 });
  }

  // Resolve partner from Prisma, S3, or fallback memory
  let partnerName = "";
  let partnerPhone = "";
  let partnerVehicle = "";
  let partnerCode = "";
  let partnerUserId = "";
  let resolvedRiderId = riderId;
  let partnerApproved = false;
  let partnerBlocked = false;

  try {
    const dbRider = await prisma.riderProfile.findFirst({
      where: { OR: [{ id: riderId }, { userId: riderId }, { riderCode: riderId }] },
      include: { user: true },
    });
    if (dbRider) {
      resolvedRiderId = dbRider.id;
      partnerUserId = dbRider.userId;
      partnerName = dbRider.user.name;
      partnerPhone = dbRider.user.mobile || "";
      partnerVehicle = dbRider.vehicleNumber || "";
      partnerCode = dbRider.riderCode;
      partnerApproved = dbRider.approvalStatus === "APPROVED";
      partnerBlocked = dbRider.user.isBlocked;
    }
  } catch {
    // ignore
  }

  if (!partnerName) {
    const s3Riders = await readS3Riders().catch(() => [] as S3RiderRecord[]);
    const s3R = s3Riders.find(
      (r) => r.id === riderId || r.userId === riderId || r.riderCode === riderId
    );
    if (s3R) {
      resolvedRiderId = s3R.id;
      partnerUserId = s3R.userId;
      partnerName = s3R.user.name;
      partnerPhone = s3R.user.mobile;
      partnerVehicle = s3R.vehicleNumber || "";
      partnerCode = s3R.riderCode;
      partnerApproved = s3R.approvalStatus === "APPROVED";
      partnerBlocked = s3R.user.isBlocked;
    }
  }

  if (!partnerName) {
    const memR = getFallbackStore().riders.find(
      (r) => r.id === riderId || r.userId === riderId || r.riderCode === riderId
    );
    if (memR) {
      resolvedRiderId = memR.id;
      partnerUserId = memR.userId;
      partnerName = memR.user.name;
      partnerPhone = memR.user.mobile;
      partnerVehicle = memR.vehicleNumber || "";
      partnerCode = memR.riderCode;
      partnerApproved = memR.approvalStatus === "APPROVED";
      partnerBlocked = memR.user.isBlocked;
    }
  }

  if (!partnerName) {
    return NextResponse.json({ error: "Selected delivery partner not found." }, { status: 404 });
  }
  if (!partnerApproved || partnerBlocked) {
    return NextResponse.json(
      { error: "Cannot assign order to an inactive or blocked partner." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
  let updatedAny = false;
  let customerUserId = "";
  let resolvedOrderNumber = rawOrderId;

  // Update Prisma if order exists in DB
  try {
    const dbOrder = await prisma.order.findFirst({
      where: { OR: [{ id: rawOrderId }, { orderNumber: rawOrderId }] },
    });
    if (dbOrder) {
      updatedAny = true;
      customerUserId = dbOrder.userId;
      resolvedOrderNumber = dbOrder.orderNumber;
      const existing = await prisma.riderAssignment.findUnique({ where: { orderId: dbOrder.id } });
      if (existing) {
        await prisma.riderAssignment.update({
          where: { orderId: dbOrder.id },
          data: { riderId: resolvedRiderId, status: "ASSIGNED", assignedAt: new Date() },
        });
      } else {
        await prisma.riderAssignment.create({
          data: {
            orderId: dbOrder.id,
            riderId: resolvedRiderId,
            status: "ASSIGNED",
            deliveryOtp,
          },
        });
      }
      if (dbOrder.status === "PLACED" || dbOrder.status === "CONFIRMED") {
        await prisma.order.update({
          where: { id: dbOrder.id },
          data: { status: "PACKED" },
        });
      }
    }
  } catch {
    // ignore DB errors and update S3
  }

  // Update S3 order store
  const s3Updated = await updateS3Order(rawOrderId, (ord) => {
    updatedAny = true;
    customerUserId = customerUserId || (ord.userId ?? "");
    resolvedOrderNumber = ord.orderNumber || resolvedOrderNumber;
    const nextStatus =
      ord.status === "PLACED" || ord.status === "CONFIRMED" ? "PACKED" : ord.status;
    return {
      ...ord,
      status: nextStatus,
      driverPartnerId: resolvedRiderId,
      assignedDriverName: partnerName,
      assignedDriverPhone: partnerPhone,
      assignedVehicleNumber: partnerVehicle || null,
      assignmentStatus: "ASSIGNED",
      assignedAt: nowIso,
      updatedAt: nowIso,
      riderAssignment: {
        id: ord.riderAssignment?.id || `asg-${Date.now()}`,
        riderId: resolvedRiderId,
        status: "ASSIGNED",
        deliveryOtp: ord.riderAssignment?.deliveryOtp || deliveryOtp,
        assignedAt: nowIso,
        rider: {
          id: resolvedRiderId,
          riderCode: partnerCode || resolvedRiderId,
          vehicleNumber: partnerVehicle,
          user: { name: partnerName, mobile: partnerPhone },
        },
      },
    };
  }).catch(() => null);

  if (s3Updated) {
    updatedAny = true;
    customerUserId = customerUserId || s3Updated.userId || "";
    resolvedOrderNumber = s3Updated.orderNumber || resolvedOrderNumber;
  }

  // Also update memory fallback if present
  const store = getFallbackStore();
  const memOrder = store.orders.find(
    (o) => o.id === rawOrderId || o.orderNumber === rawOrderId
  );
  if (memOrder) {
    updatedAny = true;
    customerUserId = customerUserId || memOrder.userId;
    resolvedOrderNumber = memOrder.orderNumber;
    const existingMem = store.assignments.find((a) => a.orderId === memOrder.id);
    if (existingMem) {
      existingMem.riderId = resolvedRiderId;
      existingMem.status = "ASSIGNED";
      existingMem.assignedAt = nowIso;
    } else {
      store.assignments.unshift({
        id: `asg-${Date.now()}`,
        orderId: memOrder.id,
        riderId: resolvedRiderId,
        status: "ASSIGNED",
        pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
        pickupCode: `PK-${memOrder.orderNumber.slice(-4)}`,
        deliveryOtp,
        qrVerified: false,
        failureReason: null,
        remarks: null,
        assignedAt: nowIso,
        pickedUpAt: null,
        deliveredAt: null,
      });
    }
    if (memOrder.status === "PLACED" || memOrder.status === "CONFIRMED") {
      memOrder.status = "PACKED";
    }
  }

  if (!updatedAny) {
    return NextResponse.json(
      { error: `Order not found for identifier: ${rawOrderId}` },
      { status: 404 }
    );
  }

  // Notify customer
  if (customerUserId) {
    try {
      await prisma.notification.create({
        data: {
          userId: customerUserId,
          type: "ORDER",
          title: `Driver Assigned · ${resolvedOrderNumber}`,
          message: `${partnerName} (${partnerVehicle || partnerPhone}) has been assigned to deliver your order ${resolvedOrderNumber}.`,
          link: `/orders/${encodeURIComponent(resolvedOrderNumber)}`,
        },
      });
    } catch {
      // ignore
    }
    await sendExpoPushToUsers({
      userIds: [customerUserId],
      title: `Driver Assigned · ${resolvedOrderNumber}`,
      body: `${partnerName} will deliver your order ${resolvedOrderNumber}.`,
      data: { orderId: resolvedOrderNumber, type: "ORDER_ASSIGNED" },
    }).catch(() => {});
  }

  return NextResponse.json(
    {
      success: true,
      assignment: s3Updated?.riderAssignment || {
        orderId: rawOrderId,
        riderId: resolvedRiderId,
        partnerUserId,
        status: "ASSIGNED",
        assignedAt: nowIso,
      },
    },
    { headers: NO_CACHE }
  );
}
