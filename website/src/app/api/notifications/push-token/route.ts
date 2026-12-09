import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const token = String(body.token || "").trim();
    const platform = String(body.platform || "android").trim();

    if (
      !token ||
      (!token.startsWith("ExponentPushToken[") && !token.startsWith("ExpoPushToken["))
    ) {
      return NextResponse.json({ error: "Valid Expo push token is required." }, { status: 400 });
    }

    await prisma.expoPushToken.upsert({
      where: { token },
      create: {
        userId: user.id,
        token,
        platform,
      },
      update: {
        userId: user.id,
        platform,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/notifications/push-token error:", error);
    return NextResponse.json({ error: "Failed to save push token." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token || "").trim();

    if (token) {
      await prisma.expoPushToken.deleteMany({
        where: { userId: user.id, token },
      });
    } else {
      await prisma.expoPushToken.deleteMany({
        where: { userId: user.id },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/notifications/push-token error:", error);
    return NextResponse.json({ error: "Failed to remove push token." }, { status: 500 });
  }
}
