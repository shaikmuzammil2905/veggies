import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminOrStaff } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { sendExpoPushToUsers } from "@/lib/expo-push";
import { readS3Orders, updateS3Order } from "@/lib/s3-orders";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdminOrStaff();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const status = req.nextUrl.searchParams.get("status");
  const accountType = req.nextUrl.searchParams.get("accountType");
  const q = req.nextUrl.searchParams.get("q")?.trim();

  const filterFallback = () => {
    const store = getFallbackStore();
    const orders = store.orders
      .filter((o) => {
        if (status && status !== "ALL" && o.status !== status) return false;
        if (accountType && accountType !== "ALL" && o.buyerAccountType !== accountType) return false;
        if (q) {
          const ql = q.toLowerCase();
          if (
            !o.orderNumber.toLowerCase().includes(ql) &&
            !o.user.name.toLowerCase().includes(ql) &&
            !o.user.mobile.includes(ql)
          ) {
            return false;
          }
        }
        return true;
      })
      .map((o) => {
        const asg = store.assignments.find((a) => a.orderId === o.id);
        const rider = asg ? store.riders.find((r) => r.id === asg.riderId) : null;
        return {
          ...o,
          riderAssignment: asg
            ? {
                ...asg,
                rider: rider
                  ? {
                      id: rider.id,
                      riderCode: rider.riderCode,
                      user: { name: rider.user.name, mobile: rider.user.mobile },
                    }
                  : null,
              }
            : null,
        };
      });
    return NextResponse.json({ orders });
  };

  try {
    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") where.status = status;
    if (accountType && accountType !== "ALL") where.buyerAccountType = accountType;
    if (q) {
      where.OR = [
        { orderNumber: { contains: q } },
        { user: { name: { contains: q } } },
        { user: { mobile: { contains: q } } },
      ];
    }

    const [dbOrders, s3Orders] = await Promise.all([
      prisma.order
        .findMany({
          where,
          include: {
            user: {
              select: { id: true, name: true, mobile: true, email: true, accountType: true, businessProfile: true },
            },
            items: true,
            statusHistory: { orderBy: { createdAt: "asc" } },
            payment: true,
            invoice: true,
            riderAssignment: {
              include: {
                rider: {
                  include: {
                    user: { select: { name: true, mobile: true } },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
      readS3Orders().catch(() => []),
    ]);

    const filteredS3 = s3Orders.filter((o) => {
      if (status && status !== "ALL" && o.status !== status) return false;
      if (accountType && accountType !== "ALL" && o.buyerAccountType !== accountType) return false;
      if (q) {
        const ql = q.toLowerCase();
        if (
          !o.orderNumber.toLowerCase().includes(ql) &&
          !o.user.name.toLowerCase().includes(ql) &&
          !o.user.mobile.includes(ql)
        ) {
          return false;
        }
      }
      return true;
    });

    const dbNums = new Set(dbOrders.map((o) => o.orderNumber));
    const orders = [
      ...dbOrders,
      ...filteredS3.filter((o) => !dbNums.has(o.orderNumber)),
    ].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json(
      { orders },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    const s3Orders = await readS3Orders().catch(() => []);
    if (s3Orders.length > 0) {
      return NextResponse.json(
        { orders: s3Orders },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    return filterFallback();
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminOrStaff();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const orderId = String(body.orderId || "");
  if (!orderId) return NextResponse.json({ error: "Order ID required." }, { status: 400 });

  const updateFallback = async () => {
    const s3Updated = await updateS3Order(orderId, (o) => {
      const nextStatus = body.status || o.status;
      return {
        ...o,
        status: nextStatus,
        deliveryDate: body.deliveryDate ?? o.deliveryDate,
        expectedDeliveryTime: body.expectedDeliveryTime ?? o.expectedDeliveryTime,
        deliveryNotes: body.deliveryNotes ?? o.deliveryNotes,
        paymentStatus: body.paymentStatus ?? o.paymentStatus,
        billingStatus: body.billingStatus ?? o.billingStatus,
        ...(nextStatus === "CONFIRMED" && !o.acceptedAt
          ? { acceptedAt: new Date().toISOString() }
          : {}),
        statusHistory: [
          ...(o.statusHistory || []),
          {
            id: `sh-${Date.now()}`,
            status: nextStatus,
            note: body.note || body.deliveryNotes || `Order updated to ${nextStatus}`,
            updatedBy: admin.name,
            createdAt: new Date().toISOString(),
          },
        ],
      };
    }).catch(() => null);
    if (s3Updated) {
      return NextResponse.json({ order: s3Updated });
    }

    const store = getFallbackStore();
    const ord = store.orders.find((o) => o.id === orderId);
    if (!ord) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const nextStatus = body.status || ord.status;
    ord.status = nextStatus;
    if (body.deliveryDate !== undefined) ord.deliveryDate = body.deliveryDate;
    if (body.expectedDeliveryTime !== undefined) ord.expectedDeliveryTime = body.expectedDeliveryTime;
    if (body.deliveryNotes !== undefined) ord.deliveryNotes = body.deliveryNotes;
    if (body.paymentStatus !== undefined) ord.paymentStatus = body.paymentStatus;
    ord.statusHistory.push({
      id: `sh-${Date.now()}`,
      status: nextStatus,
      note: body.note || body.deliveryNotes || `Order updated to ${nextStatus}`,
      updatedBy: admin.name,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ order: ord });
  };

  try {
    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) return await updateFallback();

    const nextStatus = body.status || existing.status;

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        deliveryDate: body.deliveryDate ?? existing.deliveryDate,
        expectedDeliveryTime: body.expectedDeliveryTime ?? existing.expectedDeliveryTime,
        deliveryNotes: body.deliveryNotes ?? existing.deliveryNotes,
        paymentStatus: body.paymentStatus ?? existing.paymentStatus,
        billingStatus: body.billingStatus ?? existing.billingStatus,
        ...(nextStatus === "CONFIRMED" && !existing.acceptedAt
          ? { acceptedAt: new Date() }
          : {}),
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
        payment: true,
        invoice: true,
        riderAssignment: {
          include: {
            rider: { include: { user: { select: { name: true, mobile: true } } } },
          },
        },
      },
    });

    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        status: nextStatus,
        note: body.note || body.deliveryNotes || `Order updated to ${nextStatus}`,
        updatedBy: admin.name,
      },
    });

    await prisma.notification.create({
      data: {
        userId: existing.userId,
        forAdmin: false,
        type: "ORDER",
        title: `Order ${existing.orderNumber} Updated`,
        message: `Status: ${nextStatus.replaceAll("_", " ")}. ${body.note || ""}`.trim(),
        link: `/track/${existing.orderNumber}`,
      },
    });

    await sendExpoPushToUsers({
      userIds: [existing.userId],
      title: `Order ${existing.orderNumber} Updated`,
      body: `Status: ${nextStatus.replaceAll("_", " ")}. ${body.note || ""}`.trim(),
      data: {
        type: "ORDER",
        orderNumber: existing.orderNumber,
        link: `/track/${existing.orderNumber}`,
      },
    });

    return NextResponse.json({ order: updated });
  } catch {
    return await updateFallback();
  }
}
