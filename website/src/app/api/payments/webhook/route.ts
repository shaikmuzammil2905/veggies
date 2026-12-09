import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return NextResponse.json({ error: "Webhook secret not configured." }, { status: 400 });
    }

    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (expected !== signature) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (event.event === "payment.captured") {
      const rpOrderId = event.payload?.payment?.entity?.order_id;
      const rpPaymentId = event.payload?.payment?.entity?.id;
      if (rpOrderId) {
        const payment = await prisma.payment.findFirst({
          where: { gatewayOrderId: rpOrderId },
        });
        if (payment && payment.status !== "PAID") {
          await prisma.$transaction([
            prisma.payment.update({
              where: { id: payment.id },
              data: { status: "PAID", gatewayPaymentId: rpPaymentId, rawResponse: rawBody },
            }),
            prisma.order.update({
              where: { id: payment.orderId },
              data: { paymentStatus: "PAID" },
            }),
          ]);
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
