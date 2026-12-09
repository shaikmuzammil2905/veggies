import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notifications: [] });

  const notifications = await prisma.notification.findMany({
    where:
      user.role === "ADMIN"
        ? { OR: [{ userId: user.id }, { forAdmin: true }] }
        : { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ notifications });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  if (body.markAll) {
    await prisma.notification.updateMany({
      where:
        user.role === "ADMIN"
          ? { OR: [{ userId: user.id }, { forAdmin: true }] }
          : { userId: user.id },
      data: { isRead: true },
    });
  } else if (body.id) {
    await prisma.notification.updateMany({
      where: { id: body.id },
      data: { isRead: true },
    });
  }

  return NextResponse.json({ ok: true });
}
