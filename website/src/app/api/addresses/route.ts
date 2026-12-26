import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ addresses });
  } catch {
    return NextResponse.json({ addresses: [], stateless: true });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const required = ["fullName", "mobile", "houseNo", "street", "area", "city", "state", "pincode"];
  for (const field of required) {
    if (!String(body[field] || "").trim()) {
      return NextResponse.json({ error: `${field} is required.` }, { status: 400 });
    }
  }

  const addressPayload = {
    userId: user.id,
    label: String(body.label || "Home").trim(),
    fullName: String(body.fullName).trim(),
    mobile: String(body.mobile).replace(/\D/g, "").slice(-10),
    houseNo: String(body.houseNo).trim(),
    street: String(body.street).trim(),
    area: String(body.area).trim(),
    city: String(body.city).trim(),
    state: String(body.state).trim(),
    pincode: String(body.pincode).trim(),
    instructions: body.instructions ? String(body.instructions).trim() : null,
    lat: typeof body.lat === "number" ? body.lat : null,
    lng: typeof body.lng === "number" ? body.lng : null,
  };

  try {
    if (body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const count = await prisma.address.count({ where: { userId: user.id } });
    const address = await prisma.address.create({
      data: {
        ...addressPayload,
        isDefault: Boolean(body.isDefault) || count === 0,
      },
    });

    return NextResponse.json({ address });
  } catch {
    return NextResponse.json({
      stateless: true,
      address: {
        id: `addr-${Date.now()}`,
        ...addressPayload,
        isDefault: true,
      },
    });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Address ID required." }, { status: 400 });

  const existing = await prisma.address.findFirst({
    where: { id: body.id, userId: user.id },
  });
  if (!existing) return NextResponse.json({ error: "Address not found." }, { status: 404 });

  if (body.isDefault) {
    await prisma.address.updateMany({
      where: { userId: user.id },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.update({
    where: { id: existing.id },
    data: {
      label: body.label ?? existing.label,
      fullName: body.fullName ?? existing.fullName,
      mobile: body.mobile ?? existing.mobile,
      houseNo: body.houseNo ?? existing.houseNo,
      street: body.street ?? existing.street,
      area: body.area ?? existing.area,
      city: body.city ?? existing.city,
      state: body.state ?? existing.state,
      pincode: body.pincode ?? existing.pincode,
      instructions: body.instructions ?? existing.instructions,
      isDefault: body.isDefault ?? existing.isDefault,
    },
  });

  return NextResponse.json({ address });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Address ID required." }, { status: 400 });

  await prisma.address.deleteMany({
    where: { id, userId: user.id },
  });
  return NextResponse.json({ ok: true });
}
