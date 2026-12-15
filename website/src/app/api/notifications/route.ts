import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized", notifications: [] },
      { status: 401, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  try {
    const notifications = await prisma.notification.findMany({
      where:
        user.role === "ADMIN"
          ? { OR: [{ userId: user.id }, { forAdmin: true }] }
          : { userId: user.id, forAdmin: false },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json(
      { notifications },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { notifications: [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    if (body.markAll) {
      await prisma.notification.updateMany({
        where:
          user.role === "ADMIN"
            ? { OR: [{ userId: user.id }, { forAdmin: true }] }
            : { userId: user.id, forAdmin: false },
        data: { isRead: true },
      });
    } else if (body.id) {
      await prisma.notification.updateMany({
        where:
          user.role === "ADMIN"
            ? { id: String(body.id), OR: [{ userId: user.id }, { forAdmin: true }] }
            : { id: String(body.id), userId: user.id, forAdmin: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  const clearAll = req.nextUrl.searchParams.get("clearAll") === "true";

  try {
    if (clearAll) {
      await prisma.notification.deleteMany({
        where:
          user.role === "ADMIN"
            ? { OR: [{ userId: user.id }, { forAdmin: true }] }
            : { userId: user.id, forAdmin: false },
      });
    } else if (id) {
      await prisma.notification.deleteMany({
        where:
          user.role === "ADMIN"
            ? { id: String(id), OR: [{ userId: user.id }, { forAdmin: true }] }
            : { id: String(id), userId: user.id, forAdmin: false },
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
