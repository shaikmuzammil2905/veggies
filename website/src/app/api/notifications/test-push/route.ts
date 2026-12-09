import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createAndPushNotification } from "@/lib/expo-push";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const title = String(body.title || "THE VEGGIES Fresh Update");
    const message = String(
      body.message || "Your farm-fresh vegetables are ready for tomorrow morning delivery!"
    );

    const notification = await createAndPushNotification({
      userId: user.id,
      forAdmin: false,
      type: "INFO",
      title,
      message,
      link: "/account/notifications",
    });

    return NextResponse.json({ ok: true, notification });
  } catch (error) {
    console.error("POST /api/notifications/test-push error:", error);
    return NextResponse.json({ error: "Failed to send test push." }, { status: 500 });
  }
}
