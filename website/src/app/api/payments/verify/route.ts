import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateInvoiceNumber } from "@/lib/pricing";
import { createAndPushNotification } from "@/lib/expo-push";
import { generateLedgerCode, roundQty } from "@/lib/handicraft-inventory";
import { updateS3Order } from "@/lib/s3-orders";

export const dynamic = "force-dynamic";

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

    let order = null;
    try {
      order = await prisma.order.findFirst({
        where: { id: orderId, userId: user.id },
        include: {
          items: true,
          payment: true,
          invoice: true,
          user: { include: { businessProfile: true } },
        },
      });
    } catch {
      order = null;
    }

    if (!order) {
      // Stateless order verification (e.g. Vercel serverless read-only DB)
      if (outcome === "FAILED") {
        return NextResponse.json(
          { ok: false, error: "Payment failed or cancelled by user." },
          { status: 400 }
        );
      }
      if (
        razorpayOrderId.startsWith("order_sandbox_") ||
        razorpaySignature === "sandbox"
      ) {
        const updatedS3 = await updateS3Order(orderId, (o) => ({
          ...o,
          paymentStatus: "PAID",
          status: "CONFIRMED",
          payment: o.payment
            ? {
                ...o.payment,
                status: "PAID",
                gateway: "SANDBOX",
                gatewayOrderId: razorpayOrderId || o.payment.gatewayOrderId,
                gatewayPaymentId: razorpayPaymentId || `pay_sandbox_${Date.now()}`,
              }
            : o.payment,
          statusHistory: [
            ...(o.statusHistory || []),
            {
              id: `sh-${Date.now()}`,
              status: "CONFIRMED",
              note: "Payment confirmed via Sandbox Gateway",
              updatedBy: "SANDBOX",
              createdAt: new Date().toISOString(),
            },
          ],
        })).catch(() => null);
        return NextResponse.json({
          ok: true,
          stateless: true,
          order: updatedS3 || {
            id: orderId,
            orderNumber: body.orderNumber || orderId.replace(/^ord-/, ""),
            paymentStatus: "PAID",
            status: "CONFIRMED",
          },
        });
      }
      const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
      if (keySecret && razorpayOrderId && razorpayPaymentId && razorpaySignature) {
        const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(`${razorpayOrderId}|${razorpayPaymentId}`)
          .digest("hex");
        if (expectedSignature !== razorpaySignature) {
          console.warn("[payments/verify] Invalid Razorpay signature (stateless)", {
            orderId,
            razorpayOrderId,
          });
          return NextResponse.json(
            { error: "Invalid payment signature verification." },
            { status: 400 }
          );
        }
        const updatedS3 = await updateS3Order(orderId, (o) => ({
          ...o,
          paymentStatus: "PAID",
          status: "CONFIRMED",
          payment: o.payment
            ? { ...o.payment, status: "PAID", gatewayPaymentId: razorpayPaymentId }
            : o.payment,
          statusHistory: [
            ...(o.statusHistory || []),
            {
              id: `sh-${Date.now()}`,
              status: "CONFIRMED",
              note: "Payment verified via Razorpay",
              updatedBy: "RAZORPAY",
              createdAt: new Date().toISOString(),
            },
          ],
        })).catch(() => null);
        return NextResponse.json({
          ok: true,
          stateless: true,
          order: updatedS3 || {
            id: orderId,
            orderNumber: body.orderNumber || orderId.replace(/^ord-/, ""),
            paymentStatus: "PAID",
            status: "CONFIRMED",
          },
        });
      }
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

    const keySecretDb = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    if (order.payment?.gateway === "RAZORPAY" && keySecretDb) {
      const expectedSignature = crypto
        .createHmac("sha256", keySecretDb)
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
      if (keySecretDb) {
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
        const qty = roundQty(item.quantity);
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: qty },
            totalSoldBase: { increment: qty },
          },
        });
        const prod = await tx.product.findUnique({ where: { id: item.productId } });
        if (prod) {
          await tx.inventorySale.create({
            data: {
              productId: item.productId,
              orderId: order.id,
              customerName: user.name,
              salesQty: qty,
              salesUnit: prod.salesUnit || prod.unit,
              sellingPrice: item.unitPrice,
              totalAmount: roundQty(item.lineTotal),
              notes: `Online Paid Order ${order.orderNumber}`,
              createdBy: user.name,
            },
          });
          await tx.inventoryLedger.create({
            data: {
              transactionCode: generateLedgerCode("SALE"),
              productId: item.productId,
              transactionType: "SALE",
              quantity: qty,
              originalUnit: prod.salesUnit || prod.unit,
              convertedQty: -qty,
              previousStock: roundQty(prod.stock + qty),
              updatedStock: roundQty(prod.stock),
              referenceId: order.id,
              notes: `Online Paid Order ${order.orderNumber}`,
              actorName: user.name,
              actorId: user.id,
            },
          });
        }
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

    await createAndPushNotification({
      userId: user.id,
      forAdmin: false,
      type: "ORDER",
      title: `Payment Confirmed for ${order.orderNumber}`,
      message: `₹${order.totalAmount} received. Scheduled for ${order.deliveryDate} (${order.deliverySlotLabel}).`,
      link: `/track/${order.orderNumber}`,
      data: { orderNumber: order.orderNumber },
    });

    return NextResponse.json({ ok: true, order: finalOrder });
  } catch (error) {
    console.error("POST /api/payments/verify error:", error);
    return NextResponse.json({ error: "Payment verification failed." }, { status: 500 });
  }
}
