import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: body.name ? String(body.name).trim() : user.name,
        email: body.email ? String(body.email).trim().toLowerCase() : user.email,
      },
    });

    if (user.accountType === "B2B" && body.businessProfile) {
      const bp = body.businessProfile;
      await prisma.businessProfile.upsert({
        where: { userId: user.id },
        update: {
          businessName: bp.businessName,
          businessType: bp.businessType,
          contactPerson: bp.contactPerson,
          gstNumber: bp.gstNumber || null,
          businessAddress: bp.businessAddress,
        },
        create: {
          userId: user.id,
          businessName: bp.businessName || user.name,
          businessType: bp.businessType || "Restaurant",
          contactPerson: bp.contactPerson || user.name,
          gstNumber: bp.gstNumber || null,
          businessAddress: bp.businessAddress || "",
        },
      });
    }

    const updated = await getCurrentUser();
    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
