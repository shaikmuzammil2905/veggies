import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { updateS3Order } from "@/lib/s3-orders";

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
      }).catch(() => {});
      await updateS3Order(razorpayOrderId, (o) => ({
        ...o,
        paymentStatus: "PAID",
        status: "CONFIRMED",
        payment: o.payment
          ? { ...o.payment, status: "PAID", gatewayPaymentId: razorpayPaymentId || null }
          : o.payment,
      })).catch(() => null);
    } else if (razorpayOrderId && eventName === "payment.failed") {
      await prisma.payment.updateMany({
        where: { gatewayOrderId: razorpayOrderId },
        data: { status: "FAILED" },
      }).catch(() => {});
      await prisma.order.updateMany({
        where: {
          payment: { gatewayOrderId: razorpayOrderId },
        },
        data: { paymentStatus: "FAILED" },
      }).catch(() => {});
      await updateS3Order(razorpayOrderId, (o) => ({
        ...o,
        paymentStatus: "FAILED",
        payment: o.payment ? { ...o.payment, status: "FAILED" } : o.payment,
      })).catch(() => null);
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ received: true });
  }
}
