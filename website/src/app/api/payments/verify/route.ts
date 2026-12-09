import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateInvoiceNumber } from "@/lib/pricing";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const orderId = String(body.orderId || "");
    const razorpayOrderId = String(body.razorpay_order_id || "");
    const razorpayPaymentId = String(body.razorpay_payment_id || "");
    const razorpaySignature = String(body.razorpay_signature || "");
    const outcome = body.outcome === "FAILED" ? "FAILED" : "PAID";

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: user.id },
      include: {
        items: true,
        payment: true,
        invoice: true,
        user: { include: { businessProfile: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.paymentStatus === "PAID") {
      return NextResponse.json({ ok: true, order });
    }

    if (outcome === "FAILED") {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: { paymentStatus: "FAILED" },
        }),
        prisma.payment.update({
          where: { orderId: order.id },
          data: { status: "FAILED" },
        }),
      ]);
      return NextResponse.json(
        { ok: false, error: "Payment failed or cancelled by user." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (order.payment?.gateway === "RAZORPAY" && keySecret) {
      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expectedSignature !== razorpaySignature) {
        await prisma.payment.update({
          where: { orderId: order.id },
          data: { status: "FAILED" },
        });
        return NextResponse.json(
          { error: "Invalid payment signature verification." },
          { status: 400 }
        );
      }
    } else if (order.payment?.gateway === "SANDBOX") {
      // Sandbox mode only allowed when Razorpay keys are not configured
      if (keySecret) {
        return NextResponse.json(
          { error: "Sandbox payment rejected when live gateway is configured." },
          { status: 403 }
        );
      }
      if (razorpayOrderId !== order.payment.gatewayOrderId) {
        return NextResponse.json({ error: "Invalid sandbox order reference." }, { status: 400 });
      }
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          status: "PLACED",
        },
        include: { items: true, invoice: true, payment: true },
      });

      await tx.payment.update({
        where: { orderId: order.id },
        data: {
          status: "PAID",
          gatewayPaymentId: razorpayPaymentId || `pay_sandbox_${order.orderNumber}`,
          gatewaySignature: razorpaySignature || "sandbox_verified",
        },
      });

      if (!order.invoice) {
        await tx.invoice.create({
          data: {
            invoiceNumber: generateInvoiceNumber(),
            orderId: order.id,
            subtotal: order.subtotal,
            taxAmount: order.taxAmount,
            deliveryCharge: order.deliveryCharge,
            totalAmount: order.totalAmount,
            gstNumber: order.user.businessProfile?.gstNumber || null,
          },
        });
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: "PLACED",
          note: `Payment verified (₹${order.totalAmount}). Order confirmed for next-day delivery.`,
          updatedBy: "PAYMENT_GATEWAY",
        },
      });

      await tx.cartItem.deleteMany({ where: { userId: user.id } });

      await tx.notification.create({
        data: {
          forAdmin: true,
          type: "ORDER",
          title: `Paid ${order.buyerAccountType} Order ${order.orderNumber}`,
          message: `${user.name} paid ₹${order.totalAmount} via ${order.paymentMethod}.`,
          link: "/admin?tab=orders",
        },
      });

      return updated;
    });

    const finalOrder = await prisma.order.findUnique({
      where: { id: updatedOrder.id },
      include: { items: true, invoice: true, payment: true },
    });

    return NextResponse.json({ ok: true, order: finalOrder });
  } catch (error) {
    console.error("POST /api/payments/verify error:", error);
    return NextResponse.json({ error: "Payment verification failed." }, { status: 500 });
  }
}
