import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { calculateB2CRoadDistanceAndCharge } from "@/lib/delivery-distance";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser().catch(() => null);
  const body = await req.json();

  // Never apply B2C delivery pricing rules to B2B hotel orders
  if (user?.accountType === "B2B") {
    return NextResponse.json({
      isB2B: true,
      deliveryCharge: 0,
      distanceKm: null,
      durationMinutes: null,
      rulesEnabled: false,
      outsideRadius: false,
    });
  }

  const quote = await calculateB2CRoadDistanceAndCharge({
    deliveryLat: typeof body.lat === "number" ? body.lat : null,
    deliveryLng: typeof body.lng === "number" ? body.lng : null,
    subtotal: Number(body.subtotal || 0),
    fallbackSlotCharge: typeof body.fallbackSlotCharge === "number" ? body.fallbackSlotCharge : undefined,
    fallbackFreeAbove: typeof body.fallbackFreeAbove === "number" ? body.fallbackFreeAbove : undefined,
  });

  return NextResponse.json({
    isB2B: false,
    ...quote,
  });
}
