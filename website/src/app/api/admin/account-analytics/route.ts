import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  try {
    const users = await prisma.user.findMany({
      include: {
        businessProfile: true,
        addresses: { take: 1, orderBy: { isDefault: "desc" } },
        _count: { select: { orders: true } },
        orders: { select: { totalAmount: true, paymentStatus: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const admins = users.filter((u) => u.role === "ADMIN" || u.role === "SUPER_ADMIN");
    const staff = users.filter((u) => u.role === "STAFF");
    const b2b = users.filter((u) => u.role === "CUSTOMER" && u.accountType === "B2B");
    const b2c = users.filter((u) => u.role === "CUSTOMER" && u.accountType === "B2C");

    const analytics = {
      admins: {
        total: admins.length,
        active: admins.filter((u) => !u.isBlocked).length,
        inactive: admins.filter((u) => u.isBlocked).length,
        recent: admins.filter((u) => u.createdAt >= sevenDaysAgo).length,
      },
      staff: {
        total: staff.length,
        active: staff.filter((u) => !u.isBlocked).length,
        inactive: staff.filter((u) => u.isBlocked).length,
        recent: staff.filter((u) => u.createdAt >= sevenDaysAgo).length,
      },
      b2b: {
        total: b2b.length,
        active: b2b.filter((u) => !u.isBlocked).length,
        pending: b2b.filter((u) => u.businessStatus === "PENDING").length,
        approved: b2b.filter((u) => u.businessStatus === "APPROVED").length,
        recent: b2b.filter((u) => u.createdAt >= sevenDaysAgo).length,
      },
      b2c: {
        total: b2c.length,
        active: b2c.filter((u) => !u.isBlocked).length,
        inactive: b2c.filter((u) => u.isBlocked).length,
        recent: b2c.filter((u) => u.createdAt >= sevenDaysAgo).length,
      },
    };

    const accounts = users.map((u) => {
      const totalPurchaseValue = u.orders.reduce((s, o) => s + o.totalAmount, 0);
      const outstandingBilling = u.orders
        .filter((o) => o.paymentStatus !== "PAID")
        .reduce((s, o) => s + o.totalAmount, 0);
      return {
        id: u.id,
        name: u.name,
        mobile: u.mobile,
        email: u.email,
        role: u.role,
        accountType: u.accountType,
        businessStatus: u.businessStatus,
        isBlocked: u.isBlocked,
        lat: u.lat ?? u.addresses[0]?.lat ?? null,
        lng: u.lng ?? u.addresses[0]?.lng ?? null,
        address: u.addresses[0]
          ? `${u.addresses[0].houseNo}, ${u.addresses[0].street}, ${u.addresses[0].area}, ${u.addresses[0].city}`
          : u.businessProfile?.businessAddress || "–",
        city: u.addresses[0]?.city || "Hyderabad",
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        businessProfile: u.businessProfile,
        totalOrders: u._count.orders,
        totalPurchaseValue: Math.round(totalPurchaseValue * 100) / 100,
        outstandingBilling: Math.round(outstandingBilling * 100) / 100,
      };
    });

    return NextResponse.json({ analytics, accounts }, { headers: NO_CACHE });
  } catch (err) {
    console.error("Account analytics error:", err);
    return NextResponse.json(
      { error: "Failed to load account analytics" },
      { status: 500 }
    );
  }
}
