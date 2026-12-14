import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const accountMode = user.accountType === "B2B" ? "B2B" : "B2C";

  try {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
        ...(user.role === "ADMIN"
          ? {}
          : { userId: user.id, buyerAccountType: accountMode }),
      },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
      payment: true,
      invoice: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          mobile: true,
          accountType: true,
          businessProfile: true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
}
