import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
  const slots = await prisma.deliverySlot.findMany({ orderBy: { displayOrder: "asc" } });
  return NextResponse.json({ settings, slots });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (body.settings) {
    await prisma.storeSettings.update({
      where: { id: "default" },
      data: {
        cutoffTime: body.settings.cutoffTime,
        nextDayEnabled: body.settings.nextDayEnabled,
        taxRatePercent: Number(body.settings.taxRatePercent ?? 0),
        b2bOrderBeforeApproval: Boolean(body.settings.b2bOrderBeforeApproval),
        heroTitle: body.settings.heroTitle,
        heroSubtitle: body.settings.heroSubtitle,
      },
    });
  }

  if (body.slot) {
    if (body.slot.id) {
      await prisma.deliverySlot.update({
        where: { id: body.slot.id },
        data: {
          label: body.slot.label,
          startTime: body.slot.startTime,
          endTime: body.slot.endTime,
          deliveryCharge: Number(body.slot.deliveryCharge),
          freeDeliveryAbove: Number(body.slot.freeDeliveryAbove),
          isActive: Boolean(body.slot.isActive),
        },
      });
    } else {
      await prisma.deliverySlot.create({
        data: {
          label: body.slot.label,
          startTime: body.slot.startTime,
          endTime: body.slot.endTime,
          deliveryCharge: Number(body.slot.deliveryCharge || 20),
          freeDeliveryAbove: Number(body.slot.freeDeliveryAbove || 500),
          isActive: true,
        },
      });
    }
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
  const slots = await prisma.deliverySlot.findMany({ orderBy: { displayOrder: "asc" } });
  return NextResponse.json({ settings, slots });
}
