import { readB2CDeliveryRules, type B2CDeliveryChargeConfig } from "./s3-delivery-rules";

export interface RouteQuoteResult {
  distanceKm: number | null;
  durationMinutes: number | null;
  deliveryCharge: number;
  ruleVersion: string;
  outsideRadius: boolean;
  rulesEnabled: boolean;
  distanceSource: "MAPBOX_DIRECTIONS" | "UNAVAILABLE";
  error?: string;
}

export async function getMapboxDrivingRoute(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
}): Promise<{ distanceKm: number; durationMinutes: number } | null> {
  const token = (
    process.env.MAPBOX_SERVER_TOKEN ||
    process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
    ""
  ).trim();

  if (!token) return null;

  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${params.originLng},${params.originLat};${params.destLng},${params.destLat}?overview=false&access_token=${encodeURIComponent(
    token
  )}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || typeof route.distance !== "number") return null;
    return {
      distanceKm: Math.round((route.distance / 1000) * 100) / 100,
      durationMinutes: Math.max(1, Math.round((route.duration || 0) / 60)),
    };
  } catch {
    return null;
  }
}

export function computeChargeFromConfig(
  cfg: B2CDeliveryChargeConfig,
  distanceKm: number,
  subtotal: number
): { deliveryCharge: number; outsideRadius: boolean } {
  if (!cfg.isEnabled) {
    return { deliveryCharge: 0, outsideRadius: false };
  }
  if (cfg.maxRadiusKm > 0 && distanceKm > cfg.maxRadiusKm) {
    return { deliveryCharge: 0, outsideRadius: true };
  }
  if (cfg.freeDeliveryAbove > 0 && subtotal >= cfg.freeDeliveryAbove) {
    return { deliveryCharge: 0, outsideRadius: false };
  }

  let charge = 0;

  // Check distance slabs first if configured
  const matchedSlab = cfg.slabs.find(
    (s) => distanceKm >= s.minKm && distanceKm <= s.maxKm
  );
  if (matchedSlab) {
    charge = matchedSlab.charge;
  } else {
    const extraKm = Math.max(0, distanceKm - cfg.baseDistanceKm);
    charge = cfg.baseCharge + extraKm * cfg.perExtraKmCharge;
  }

  // Add active special charges
  for (const sc of cfg.specialCharges || []) {
    if (sc.isActive && sc.charge > 0) {
      charge += sc.charge;
    }
  }

  if (cfg.minCharge > 0) charge = Math.max(cfg.minCharge, charge);
  if (cfg.maxCharge > 0) charge = Math.min(cfg.maxCharge, charge);

  return {
    deliveryCharge: Math.round(charge * 100) / 100,
    outsideRadius: false,
  };
}

export async function calculateB2CRoadDistanceAndCharge(params: {
  deliveryLat: number | null | undefined;
  deliveryLng: number | null | undefined;
  subtotal: number;
  fallbackSlotCharge?: number;
  fallbackFreeAbove?: number;
}): Promise<RouteQuoteResult> {
  const cfg = await readB2CDeliveryRules();

  if (!cfg.isEnabled) {
    const fallbackCharge =
      typeof params.fallbackSlotCharge === "number" &&
      typeof params.fallbackFreeAbove === "number" &&
      params.subtotal < params.fallbackFreeAbove
        ? params.fallbackSlotCharge
        : 0;
    return {
      distanceKm: null,
      durationMinutes: null,
      deliveryCharge: fallbackCharge,
      ruleVersion: cfg.version,
      outsideRadius: false,
      rulesEnabled: false,
      distanceSource: "UNAVAILABLE",
    };
  }

  if (
    typeof params.deliveryLat !== "number" ||
    typeof params.deliveryLng !== "number"
  ) {
    return {
      distanceKm: null,
      durationMinutes: null,
      deliveryCharge: cfg.minCharge || cfg.baseCharge,
      ruleVersion: cfg.version,
      outsideRadius: false,
      rulesEnabled: true,
      distanceSource: "UNAVAILABLE",
      error: "Delivery coordinates required for road-distance calculation.",
    };
  }

  const route = await getMapboxDrivingRoute({
    originLat: cfg.pickupLat,
    originLng: cfg.pickupLng,
    destLat: params.deliveryLat,
    destLng: params.deliveryLng,
  });

  if (!route) {
    return {
      distanceKm: null,
      durationMinutes: null,
      deliveryCharge: cfg.minCharge || cfg.baseCharge,
      ruleVersion: cfg.version,
      outsideRadius: false,
      rulesEnabled: true,
      distanceSource: "UNAVAILABLE",
      error: "Mapbox Directions unavailable; base/minimum charge applied.",
    };
  }

  const { deliveryCharge, outsideRadius } = computeChargeFromConfig(
    cfg,
    route.distanceKm,
    params.subtotal
  );

  return {
    distanceKm: route.distanceKm,
    durationMinutes: route.durationMinutes,
    deliveryCharge,
    ruleVersion: cfg.version,
    outsideRadius,
    rulesEnabled: true,
    distanceSource: "MAPBOX_DIRECTIONS",
  };
}
