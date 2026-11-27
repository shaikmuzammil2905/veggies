import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const accountType = req.nextUrl.searchParams.get("accountType");
  const where: Record<string, unknown> = { role: "CUSTOMER" };
  if (accountType === "B2B" || accountType === "B2C") {
    where.accountType = accountType;
  }

  const users = await prisma.user.findMany({
    where,
    include: {
      businessProfile: true,
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const userId = String(body.userId || "");
  if (!userId) return NextResponse.json({ error: "User ID required." }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      businessStatus: body.businessStatus,
      isBlocked: body.isBlocked,
    },
    include: { businessProfile: true },
  });

  if (body.allowPayLater !== undefined && updated.businessProfile) {
    await prisma.businessProfile.update({
      where: { userId },
      data: { allowPayLater: Boolean(body.allowPayLater) },
    });
  }

  if (body.businessStatus === "APPROVED" || body.businessStatus === "REJECTED") {
    await prisma.notification.create({
      data: {
        userId,
        forAdmin: false,
        type: "BUSINESS",
        title: `Business Account ${body.businessStatus}`,
        message:
          body.businessStatus === "APPROVED"
            ? "Your B2B business account is approved! Wholesale prices are now active."
            : "Your B2B business application was not approved. Please contact support.",
        link: "/account",
      },
    });
  }

  return NextResponse.json({ user: updated });
}
