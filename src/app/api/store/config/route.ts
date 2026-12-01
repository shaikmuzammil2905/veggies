import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getNextDayDateString } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });
    const slots = await prisma.deliverySlot.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json(
      {
        settings,
        slots,
        nextDayDate: getNextDayDateString(),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      {
        settings: {
          heroTitle: "Fresh Today, Delivered Tomorrow.",
          heroSubtitle:
            "Farm-fresh vegetables for your home, restaurant, hotel and catering needs.",
        },
        slots: [
          {
            id: "slot-morning",
            label: "Morning Slot (6:00 AM - 9:00 AM)",
            startTime: "06:00",
            endTime: "09:00",
            deliveryCharge: 20,
            freeDeliveryAbove: 500,
          },
        ],
        nextDayDate: getNextDayDateString(),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
