import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getNextDayDateString } from "@/lib/pricing";

export async function GET() {
  const settings = await prisma.storeSettings.findUnique({
    where: { id: "default" },
  });
  const slots = await prisma.deliverySlot.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: "asc" },
  });
  return NextResponse.json({
    settings,
    slots,
    nextDayDate: getNextDayDateString(),
  });
}
