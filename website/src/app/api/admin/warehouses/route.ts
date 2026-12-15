import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  try {
    const warehouses = await prisma.warehouse.findMany({
      include: {
        _count: { select: { inventory: true, staff: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ warehouses });
  } catch {
    return NextResponse.json({ warehouses: [] });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "Hyderabad").trim();
    const lat = Number(body.lat || 17.4948);
    const lng = Number(body.lng || 78.3996);
    const radiusKm = Number(body.radiusKm || 10);
    const servicePincodes = String(body.servicePincodes || "").trim();
    const code =
      String(body.code || "").trim().toUpperCase() ||
      `WH-${Date.now().toString().slice(-4)}`;

    if (!name || !address) {
      return NextResponse.json(
        { error: "Warehouse name and address are required" },
        { status: 400 }
      );
    }

    const warehouse = await prisma.warehouse.create({
      data: {
        code,
        name,
        address,
        city,
        lat,
        lng,
        radiusKm,
        servicePincodes,
        isActive: body.isActive !== false,
      },
    });
    return NextResponse.json({ warehouse }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create warehouse" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Warehouse id is required" }, { status: 400 });
    }

    const warehouse = await prisma.warehouse.update({
      where: { id },
      data: {
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(typeof body.radiusKm === "number" ? { radiusKm: body.radiusKm } : {}),
        ...(typeof body.servicePincodes === "string"
          ? { servicePincodes: body.servicePincodes }
          : {}),
      },
    });
    return NextResponse.json({ warehouse });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update warehouse" },
      { status: 500 }
    );
  }
}
