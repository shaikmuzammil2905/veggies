import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";

  if (!secret || !signature) {
    return NextResponse.json({ error: "Missing webhook signature or secret" }, { status: 400 });
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (expected !== signature) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody);
    const paymentEntity = event?.payload?.payment?.entity;
    const razorpayOrderId = paymentEntity?.order_id;
    const razorpayPaymentId = paymentEntity?.id;
    const eventName = String(event?.event || "");

    if (razorpayOrderId && eventName === "payment.captured") {
      await prisma.payment.updateMany({
        where: { gatewayOrderId: razorpayOrderId },
        data: {
          status: "PAID",
          gatewayPaymentId: razorpayPaymentId || undefined,
        },
      });
      await prisma.order.updateMany({
        where: {
          payment: { gatewayOrderId: razorpayOrderId },
        },
        data: {
          paymentStatus: "PAID",
          status: "CONFIRMED",
        },
      });
    } else if (razorpayOrderId && eventName === "payment.failed") {
      await prisma.payment.updateMany({
        where: { gatewayOrderId: razorpayOrderId },
        data: { status: "FAILED" },
      });
      await prisma.order.updateMany({
        where: {
          payment: { gatewayOrderId: razorpayOrderId },
        },
        data: { paymentStatus: "FAILED" },
      });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ received: true });
  }
}
