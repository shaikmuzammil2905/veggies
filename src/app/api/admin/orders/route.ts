import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const status = req.nextUrl.searchParams.get("status");
  const accountType = req.nextUrl.searchParams.get("accountType");
  const q = req.nextUrl.searchParams.get("q")?.trim();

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

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: {
        select: { id: true, name: true, mobile: true, email: true, accountType: true, businessProfile: true },
      },
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
      payment: true,
      invoice: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const orderId = String(body.orderId || "");
  if (!orderId) return NextResponse.json({ error: "Order ID required." }, { status: 400 });

  const existing = await prisma.order.findUnique({ where: { id: orderId } });
  if (!existing) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const nextStatus = body.status || existing.status;

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: nextStatus,
      deliveryDate: body.deliveryDate ?? existing.deliveryDate,
      expectedDeliveryTime: body.expectedDeliveryTime ?? existing.expectedDeliveryTime,
      deliveryNotes: body.deliveryNotes ?? existing.deliveryNotes,
      paymentStatus: body.paymentStatus ?? existing.paymentStatus,
    },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
      payment: true,
      invoice: true,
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

  return NextResponse.json({ order: updated });
}
