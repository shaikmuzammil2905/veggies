import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  readB2CDeliveryRules,
  writeB2CDeliveryRules,
  type B2CDeliveryChargeConfig,
} from "@/lib/s3-delivery-rules";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const config = await readB2CDeliveryRules();
  return NextResponse.json({ config }, { headers: NO_CACHE });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const current = await readB2CDeliveryRules();

  const nextVersionNum = Number(String(current.version || "v1").replace(/\D/g, "") || "1") + 1;
  const updatedConfig: B2CDeliveryChargeConfig = {
    isEnabled: Boolean(body.isEnabled),
    version: `v${nextVersionNum}`,
    pickupLat: Number(body.pickupLat ?? current.pickupLat),
    pickupLng: Number(body.pickupLng ?? current.pickupLng),
    pickupAddress: String(body.pickupAddress ?? current.pickupAddress),
    baseCharge: Math.max(0, Number(body.baseCharge ?? 0)),
    baseDistanceKm: Math.max(0, Number(body.baseDistanceKm ?? 0)),
    perExtraKmCharge: Math.max(0, Number(body.perExtraKmCharge ?? 0)),
    minCharge: Math.max(0, Number(body.minCharge ?? 0)),
    maxCharge: Math.max(0, Number(body.maxCharge ?? 0)),
    freeDeliveryAbove: Math.max(0, Number(body.freeDeliveryAbove ?? 0)),
    maxRadiusKm: Math.max(0, Number(body.maxRadiusKm ?? 25)),
    slabs: Array.isArray(body.slabs) ? body.slabs : current.slabs,
    specialCharges: Array.isArray(body.specialCharges)
      ? body.specialCharges
      : current.specialCharges,
    updatedAt: new Date().toISOString(),
  };

  await writeB2CDeliveryRules(updatedConfig);

  try {
    await prisma.deliveryChargeRule.upsert({
      where: { id: "b2c-default" },
      update: {
        isEnabled: updatedConfig.isEnabled,
        version: updatedConfig.version,
        pickupLat: updatedConfig.pickupLat,
        pickupLng: updatedConfig.pickupLng,
        pickupAddress: updatedConfig.pickupAddress,
        baseCharge: updatedConfig.baseCharge,
        baseDistanceKm: updatedConfig.baseDistanceKm,
        perExtraKmCharge: updatedConfig.perExtraKmCharge,
        minCharge: updatedConfig.minCharge,
        maxCharge: updatedConfig.maxCharge,
        freeDeliveryAbove: updatedConfig.freeDeliveryAbove,
        maxRadiusKm: updatedConfig.maxRadiusKm,
        slabsJson: JSON.stringify(updatedConfig.slabs),
        specialChargesJson: JSON.stringify(updatedConfig.specialCharges),
      },
      create: {
        id: "b2c-default",
        isEnabled: updatedConfig.isEnabled,
        version: updatedConfig.version,
        pickupLat: updatedConfig.pickupLat,
        pickupLng: updatedConfig.pickupLng,
        pickupAddress: updatedConfig.pickupAddress,
        baseCharge: updatedConfig.baseCharge,
        baseDistanceKm: updatedConfig.baseDistanceKm,
        perExtraKmCharge: updatedConfig.perExtraKmCharge,
        minCharge: updatedConfig.minCharge,
        maxCharge: updatedConfig.maxCharge,
        freeDeliveryAbove: updatedConfig.freeDeliveryAbove,
        maxRadiusKm: updatedConfig.maxRadiusKm,
        slabsJson: JSON.stringify(updatedConfig.slabs),
        specialChargesJson: JSON.stringify(updatedConfig.specialCharges),
      },
    });
  } catch {
    // ignore DB errors if S3 persisted
  }

  return NextResponse.json({ ok: true, config: updatedConfig }, { headers: NO_CACHE });
}
