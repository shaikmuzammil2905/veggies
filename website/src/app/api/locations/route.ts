import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdminOrStaff } from "@/lib/auth";
import {
  readS3Locations,
  upsertS3Location,
  type LocationCategory,
} from "@/lib/s3-locations";
import { readS3Riders } from "@/lib/s3-riders";
import { readS3Orders } from "@/lib/s3-orders";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(req: NextRequest) {
  const admin = await requireAdminOrStaff();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const filterCategory = req.nextUrl.searchParams.get("category") || "ALL";

  const [locations, riders, s3Orders] = await Promise.all([
    readS3Locations().catch(() => []),
    readS3Riders().catch(() => []),
    readS3Orders().catch(() => []),
  ]);

  // Merge rider live GPS locations from S3 riders store if newer
  const locMap = new Map(locations.map((l) => [l.userId, l]));
  for (const r of riders) {
    if (typeof r.currentLat === "number" && typeof r.currentLng === "number") {
      const existing = locMap.get(r.userId);
      const riderTime = r.lastLocationAt ? new Date(r.lastLocationAt).getTime() : 0;
      const existingTime = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
      if (!existing || riderTime >= existingTime) {
        const activeOrder = s3Orders.find(
          (o) =>
            (o.driverPartnerId === r.id || o.driverPartnerId === r.userId) &&
            !["DELIVERED", "CANCELLED"].includes(o.status)
        );
        locMap.set(r.userId, {
          userId: r.userId,
          name: r.user.name,
          mobile: r.user.mobile,
          category: "RIDER",
          lat: r.currentLat,
          lng: r.currentLng,
          address: `${r.vehicleType} (${r.vehicleNumber})`,
          city: "Hyderabad",
          isOnline: r.isOnline,
          permissionGranted: true,
          activeOrderId: activeOrder?.id || null,
          activeOrderNumber: activeOrder?.orderNumber || null,
          deliveryStatus: activeOrder?.assignmentStatus || activeOrder?.status || null,
          updatedAt: r.lastLocationAt || r.createdAt,
        });
      }
    }
  }

  // Also include saved user/address coordinates from Prisma where available
  try {
    const dbUsers = await prisma.user.findMany({
      where: {
        OR: [{ lat: { not: null } }, { addresses: { some: { lat: { not: null } } } }],
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        role: true,
        accountType: true,
        lat: true,
        lng: true,
        updatedAt: true,
        addresses: {
          where: { lat: { not: null } },
          take: 1,
          select: { lat: true, lng: true, area: true, city: true, street: true },
        },
      },
      take: 200,
    });

    for (const u of dbUsers) {
      if (locMap.has(u.id)) continue;
      const lat = u.lat ?? u.addresses[0]?.lat ?? null;
      const lng = u.lng ?? u.addresses[0]?.lng ?? null;
      if (typeof lat !== "number" || typeof lng !== "number") continue;
      const cat: LocationCategory =
        u.role === "ADMIN" || u.role === "SUPER_ADMIN"
          ? "ADMIN"
          : u.role === "STAFF"
            ? "STAFF"
            : u.role === "RIDER"
              ? "RIDER"
              : u.accountType === "B2B"
                ? "B2B"
                : "B2C";
      locMap.set(u.id, {
        userId: u.id,
        name: u.name,
        mobile: u.mobile,
        category: cat,
        lat,
        lng,
        address: u.addresses[0]
          ? `${u.addresses[0].street}, ${u.addresses[0].area}, ${u.addresses[0].city}`
          : "Registered Location",
        city: u.addresses[0]?.city || "Hyderabad",
        isOnline: false,
        permissionGranted: true,
        updatedAt: u.updatedAt.toISOString(),
      });
    }
  } catch {
    // ignore DB errors
  }

  let allLocations = Array.from(locMap.values());
  if (filterCategory !== "ALL") {
    allLocations = allLocations.filter((l) => l.category === filterCategory);
  }

  // Active orders with coordinates for Live Orders Map
  const activeOrders = s3Orders
    .filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status))
    .slice(0, 100);

  return NextResponse.json(
    {
      locations: allLocations,
      activeOrders,
    },
    { headers: NO_CACHE }
  );
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "Valid lat and lng required." }, { status: 400 });
  }

  const category: LocationCategory =
    user.role === "ADMIN" || user.role === "SUPER_ADMIN"
      ? "ADMIN"
      : user.role === "STAFF"
        ? "STAFF"
        : user.role === "RIDER"
          ? "RIDER"
          : user.accountType === "B2B"
            ? "B2B"
            : "B2C";

  const updated = await upsertS3Location({
    userId: user.id,
    name: user.name,
    mobile: user.mobile,
    category,
    lat,
    lng,
    accuracy: typeof body.accuracy === "number" ? body.accuracy : null,
    address: body.address ? String(body.address) : null,
    city: body.city ? String(body.city) : "Hyderabad",
    isOnline: body.isOnline ?? true,
    permissionGranted: true,
    activeOrderId: body.activeOrderId ? String(body.activeOrderId) : null,
    activeOrderNumber: body.activeOrderNumber ? String(body.activeOrderNumber) : null,
    deliveryStatus: body.deliveryStatus ? String(body.deliveryStatus) : null,
    updatedAt: new Date().toISOString(),
  });

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { lat, lng, lastLoginAt: new Date() },
    });
  } catch {
    // ignore DB errors for demo/S3 users
  }

  return NextResponse.json({ ok: true, count: updated.length }, { headers: NO_CACHE });
}
