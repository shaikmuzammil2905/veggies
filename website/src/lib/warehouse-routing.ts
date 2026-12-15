import { prisma } from "@/lib/prisma";

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function findNearestEligibleWarehouse(params: {
  lat?: number | null;
  lng?: number | null;
  pincode?: string | null;
  items?: { productId: string; quantity: number }[];
}) {
  try {
    const warehouses = await prisma.warehouse.findMany({
      where: { isActive: true },
      include: { inventory: true },
    });
    if (warehouses.length === 0) return null;

    const cleanPin = String(params.pincode || "").trim();
    const candidates = warehouses
      .map((w) => {
        const distanceKm =
          typeof params.lat === "number" && typeof params.lng === "number"
            ? haversineKm(params.lat, params.lng, w.lat, w.lng)
            : 0;
        const pincodes = w.servicePincodes
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean);
        const matchesPincode = cleanPin ? pincodes.includes(cleanPin) : false;
        const withinRadius =
          typeof params.lat === "number" && typeof params.lng === "number"
            ? distanceKm <= w.radiusKm
            : true;

        const hasStock =
          !params.items ||
          params.items.length === 0 ||
          w.inventory.length === 0 ||
          params.items.every((reqItem) => {
            const inv = w.inventory.find((i) => i.productId === reqItem.productId);
            return !inv || inv.stock >= reqItem.quantity;
          });

        return {
          warehouse: w,
          distanceKm,
          matchesPincode,
          withinRadius,
          hasStock,
        };
      })
      .filter((c) => (c.matchesPincode || c.withinRadius) && c.hasStock)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return candidates[0]?.warehouse || warehouses[0];
  } catch {
    return null;
  }
}
