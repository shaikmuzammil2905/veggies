import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

const g = globalThis as unknown as {
  __veggiesFallbackSettings?: {
    settings: {
      id: string;
      cutoffTime: string;
      nextDayEnabled: boolean;
      taxRatePercent: number;
      b2bOrderBeforeApproval: boolean;
      heroTitle: string;
      heroSubtitle: string;
    };
    slots: Array<{
      id: string;
      label: string;
      startTime: string;
      endTime: string;
      deliveryCharge: number;
      freeDeliveryAbove: number;
      isActive: boolean;
      displayOrder: number;
    }>;
  };
};

function getFallbackSettings() {
  if (!g.__veggiesFallbackSettings) {
    g.__veggiesFallbackSettings = {
      settings: {
        id: "default",
        cutoffTime: "21:00",
        nextDayEnabled: true,
        taxRatePercent: 0,
        b2bOrderBeforeApproval: false,
        heroTitle: "Fresh Today, Delivered Tomorrow.",
        heroSubtitle: "Farm-fresh vegetables for your home, restaurant, hotel and catering needs.",
      },
      slots: [
        {
          id: "slot-1",
          label: "Morning Slot (6:00 AM - 9:00 AM)",
          startTime: "06:00",
          endTime: "09:00",
          deliveryCharge: 20,
          freeDeliveryAbove: 500,
          isActive: true,
          displayOrder: 1,
        },
        {
          id: "slot-2",
          label: "Mid-Morning Slot (9:00 AM - 12:00 PM)",
          startTime: "09:00",
          endTime: "12:00",
          deliveryCharge: 20,
          freeDeliveryAbove: 500,
          isActive: true,
          displayOrder: 2,
        },
        {
          id: "slot-3",
          label: "Evening Slot (4:00 PM - 7:00 PM)",
          startTime: "16:00",
          endTime: "19:00",
          deliveryCharge: 25,
          freeDeliveryAbove: 700,
          isActive: true,
          displayOrder: 3,
        },
      ],
    };
  }
  return g.__veggiesFallbackSettings;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
    const slots = await prisma.deliverySlot.findMany({ orderBy: { displayOrder: "asc" } });
    if (!settings) return NextResponse.json(getFallbackSettings());
    return NextResponse.json({ settings, slots });
  } catch {
    return NextResponse.json(getFallbackSettings());
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();

  try {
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
  } catch {
    const fb = getFallbackSettings();
    if (body.settings) {
      fb.settings = { ...fb.settings, ...body.settings };
    }
    if (body.slot) {
      if (body.slot.id) {
        fb.slots = fb.slots.map((s) => (s.id === body.slot.id ? { ...s, ...body.slot } : s));
      } else {
        fb.slots.push({
          id: `slot-${Date.now()}`,
          label: body.slot.label,
          startTime: body.slot.startTime,
          endTime: body.slot.endTime,
          deliveryCharge: Number(body.slot.deliveryCharge || 20),
          freeDeliveryAbove: Number(body.slot.freeDeliveryAbove || 500),
          isActive: true,
          displayOrder: fb.slots.length + 1,
        });
      }
    }
    return NextResponse.json(fb);
  }
}
