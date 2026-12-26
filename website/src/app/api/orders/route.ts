import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createAndPushNotification } from "@/lib/expo-push";
import { generateLedgerCode, roundQty } from "@/lib/handicraft-inventory";
import { appendS3Order, readS3Orders, S3OrderRecord } from "@/lib/s3-orders";
import { getHotelConfigForUser } from "@/lib/s3-hotel-pricing";
import { calculateB2CRoadDistanceAndCharge } from "@/lib/delivery-distance";
import {
  calculateEffectiveUnitPrice,
  generateInvoiceNumber,
  generateOrderNumber,
  getNextDayDateString,
} from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const typeFilter = req.nextUrl.searchParams.get("type"); // ALL | B2C | B2B
  const accountMode = user.accountType === "B2B" ? "B2B" : "B2C";
  const where: Record<string, unknown> = {
    userId: user.id,
    ...(user.role === "ADMIN"
      ? typeFilter === "B2C" || typeFilter === "B2B"
        ? { buyerAccountType: typeFilter }
        : {}
      : { buyerAccountType: accountMode }),
  };

  try {
    const [dbOrders, s3Orders] = await Promise.all([
      prisma.order
        .findMany({
          where,
          include: {
            items: true,
            invoice: true,
            payment: true,
          },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
      readS3Orders().catch(() => []),
    ]);

    const filteredS3 = s3Orders.filter((o) => {
      if (o.userId !== user.id) return false;
      if (user.role === "ADMIN") {
        if (typeFilter === "B2C" || typeFilter === "B2B") {
          return o.buyerAccountType === typeFilter;
        }
        return true;
      }
      return o.buyerAccountType === accountMode;
    });

    const dbNums = new Set(dbOrders.map((o) => o.orderNumber));
    const merged = [
      ...dbOrders,
      ...filteredS3.filter((o) => !dbNums.has(o.orderNumber)),
    ].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ orders: merged });
  } catch {
    const s3Orders = await readS3Orders().catch(() => []);
    const filteredS3 = s3Orders.filter(
      (o) => o.userId === user.id && o.buyerAccountType === accountMode
    );
    return NextResponse.json({ orders: filteredS3, stateless: true });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to place an order." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const addressId = String(body.addressId || "");
    const slotId = String(body.slotId || body.deliverySlotId || "");
    const paymentMethod = String(body.paymentMethod || "UPI").toUpperCase();
    const billingMethod = String(
      body.billingMethod ||
        (paymentMethod === "DIRECT_BILLING" ||
        paymentMethod === "PAY_ON_DELIVERY" ||
        paymentMethod === "CREDIT"
          ? paymentMethod
          : paymentMethod === "COD"
            ? "PAY_ON_DELIVERY"
            : "ONLINE")
    ).toUpperCase();
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey) : null;
    const clientItems = Array.isArray(body.items) ? body.items : [];
    const clientAddress = body.address || null;
    const placementLat =
      typeof body.placementLat === "number" ? body.placementLat : null;
    const placementLng =
      typeof body.placementLng === "number" ? body.placementLng : null;
    const deliveryLat =
      typeof body.deliveryLat === "number"
        ? body.deliveryLat
        : typeof clientAddress?.lat === "number"
          ? clientAddress.lat
          : null;
    const deliveryLng =
      typeof body.deliveryLng === "number"
        ? body.deliveryLng
        : typeof clientAddress?.lng === "number"
          ? clientAddress.lng
          : null;
    const isB2BAccount = user.accountType === "B2B";
    const isDirectOrCod =
      paymentMethod === "COD" ||
      paymentMethod === "DIRECT_BILLING" ||
      paymentMethod === "PAY_ON_DELIVERY" ||
      paymentMethod === "CREDIT";
    const isCod = isDirectOrCod;

    // Load isolated custom hotel pricing if B2B
    let hotelPrices: Record<string, number> = {};
    let hotelBillingAllowed = true;
    if (isB2BAccount) {
      const cfg = await getHotelConfigForUser(user.id).catch(() => null);
      if (cfg?.prices) hotelPrices = { ...cfg.prices };
      if (billingMethod === "CREDIT" && !cfg?.creditApproved) {
        hotelBillingAllowed = false;
      }
      try {
        const dbHotelPrices = await prisma.hotelProductPrice.findMany({
          where: { userId: user.id },
          select: { productId: true, customPrice: true },
        });
        for (const row of dbHotelPrices) {
          hotelPrices[row.productId] = row.customPrice;
        }
      } catch {
        // ignore
      }
    }
    if (!hotelBillingAllowed) {
      return NextResponse.json(
        { error: "Credit billing is not approved for your hotel account." },
        { status: 403 }
      );
    }

    const createStatelessOrder = async () => {
      const orderNumber = generateOrderNumber();
      const deliveryDate = isB2BAccount
        ? "Admin Controlled Dispatch"
        : getNextDayDateString();
      const deliverySlotLabel = isB2BAccount
        ? "Direct B2B Order (Admin Dispatched)"
        : "Morning Slot (6:00 AM - 9:00 AM)";
      const billingStatus =
        billingMethod === "CREDIT" ? "CREDIT_OUTSTANDING" : "PENDING";
      const subtotal = clientItems.reduce(
        (s: number, it: { lineTotal?: number; unitPrice?: number; quantity?: number; productId?: string; id?: string }) => {
          const pid = String(it.productId || it.id || "");
          const qty = Number(it.quantity || 1);
          const customPrice = isB2BAccount ? hotelPrices[pid] : undefined;
          const unitPrice =
            typeof customPrice === "number" && customPrice > 0
              ? customPrice
              : Number(it.unitPrice || 0);
          return s + unitPrice * qty;
        },
        0
      );
      const deliveryCharge = subtotal > 0 && subtotal < 500 ? 20 : 0;
      const totalAmount = Math.max(1, roundQty(subtotal + deliveryCharge));
      const normalizedItems = clientItems.map(
        (
          it: {
            id?: string;
            productId?: string;
            productName?: string;
            name?: string;
            unit?: string;
            quantity?: number;
            unitPrice?: number;
            lineTotal?: number;
            image?: string;
            slug?: string;
            product?: { name?: string; unit?: string };
          },
          idx: number
        ) => {
          const pid = String(it.productId || it.id || "");
          const qty = Number(it.quantity || 1);
          const customPrice = isB2BAccount ? hotelPrices[pid] : undefined;
          const unitPrice =
            typeof customPrice === "number" && customPrice > 0
              ? customPrice
              : Number(it.unitPrice || 0);
          return {
            id: String(it.id || `oi-${orderNumber}-${idx}`),
            productId: pid,
            productName: String(
              it.productName || it.name || it.product?.name || "Fresh Produce"
            ),
            unit: String(it.unit || it.product?.unit || "KG"),
            quantity: qty,
            unitPrice,
            lineTotal: roundQty(unitPrice * qty),
            image: it.image || "",
            slug: it.slug || "",
          };
        }
      );
      const nowIso = new Date().toISOString();
      const invoiceNumber = generateInvoiceNumber();
      const orderObj: S3OrderRecord = {
        id: `ord-${orderNumber}`,
        orderNumber,
        userId: user.id,
        buyerAccountType: isB2BAccount ? "B2B" : "B2C",
        status: "PLACED",
        paymentMethod,
        paymentStatus: "PENDING",
        billingMethod,
        billingStatus,
        placementLat,
        placementLng,
        deliveryLat,
        deliveryLng,
        subtotal,
        discount: 0,
        deliveryCharge,
        taxAmount: 0,
        totalAmount,
        addressSnapshot: JSON.stringify(clientAddress || {}),
        deliveryDate,
        deliverySlotLabel,
        items: normalizedItems,
        statusHistory: [
          {
            id: `sh-${orderNumber}-0`,
            status: "PLACED",
            note: isCod ? "Order placed (Cash on Delivery)" : "Order placed, awaiting payment",
            updatedBy: user.name || "Customer",
            createdAt: nowIso,
          },
        ],
        user: {
          id: user.id,
          name: user.name || "Customer",
          mobile: user.mobile || (clientAddress?.mobile ? String(clientAddress.mobile) : ""),
          email: user.email || null,
          accountType: user.accountType === "B2B" ? "B2B" : "B2C",
          businessProfile:
            "businessProfile" in user && user.businessProfile
              ? { businessName: user.businessProfile.businessName }
              : null,
        },
        invoice: { invoiceNumber },
        payment: {
          id: `pay-${orderNumber}`,
          gateway: isCod ? "COD" : "RAZORPAY",
          gatewayOrderId: null,
          gatewayPaymentId: null,
          amount: totalAmount,
          status: "PENDING",
          createdAt: nowIso,
        },
        riderAssignment: null,
        createdAt: nowIso,
      };

      if (isCod) {
        await appendS3Order(orderObj).catch(() => {});
        await createAndPushNotification({
          forAdmin: true,
          title: `New ${orderObj.buyerAccountType} Order · ${orderObj.orderNumber}`,
          message: `${orderObj.user.name} placed a ${orderObj.buyerAccountType} order for ₹${orderObj.totalAmount} (${billingMethod.replaceAll("_", " ")}).`,
          type: "ORDER",
          link: "/admin/orders",
        }).catch(() => {});
        return NextResponse.json({ ok: true, stateless: true, requiresPayment: false, order: orderObj });
      }

      const keyId = (
        process.env.RAZORPAY_KEY_ID ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
        ""
      ).trim();
      const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
      if (keyId && keySecret) {
        try {
          const amountPaise = Math.max(100, Math.round(totalAmount * 100));
          const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
          const rpOrder = await razorpay.orders.create({
            amount: amountPaise,
            currency: "INR",
            receipt: orderNumber,
          });
          if (orderObj.payment) {
            orderObj.payment.gatewayOrderId = rpOrder.id;
          }
          await appendS3Order(orderObj).catch(() => {});
          console.info("[orders/POST] Razorpay stateless order created", {
            orderNumber,
            rpOrderId: rpOrder.id,
            amountPaise,
            paymentMethod,
          });
          return NextResponse.json({
            ok: true,
            stateless: true,
            requiresPayment: true,
            gatewayMode: "RAZORPAY",
            razorpayKeyId: keyId,
            razorpayOrderId: rpOrder.id,
            amount: rpOrder.amount,
            order: orderObj,
          });
        } catch (rpErr) {
          console.error("[orders/POST] Razorpay create order error (stateless)", {
            orderNumber,
            message: rpErr instanceof Error ? rpErr.message : String(rpErr),
          });
          return NextResponse.json(
            { error: "Payment gateway initialization failed. Please verify Razorpay keys and retry." },
            { status: 502 }
          );
        }
      }

      await appendS3Order(orderObj).catch(() => {});
      return NextResponse.json({
        ok: true,
        stateless: true,
        requiresPayment: true,
        gatewayMode: "SANDBOX",
        razorpayOrderId: `order_sandbox_${orderNumber}`,
        amount: Math.round(totalAmount * 100),
        order: orderObj,
      });
    };

    try {
      if (idempotencyKey) {
        const existingOrder = await prisma.order.findUnique({
          where: { idempotencyKey },
          include: { items: true, invoice: true, payment: true },
        });
        if (existingOrder) {
          return NextResponse.json({ order: existingOrder, duplicate: true });
        }
      }

      const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
      if (
        user.accountType === "B2B" &&
        user.businessStatus !== "APPROVED" &&
        !settings?.b2bOrderBeforeApproval
      ) {
        return NextResponse.json(
          { error: "Your B2B business account is pending admin approval before placing orders." },
          { status: 403 }
        );
      }

      const isApprovedB2B = user.accountType === "B2B" && user.businessStatus === "APPROVED";

      const address = await prisma.address.findFirst({
        where: { id: addressId, userId: user.id },
      });
      if (!address && clientItems.length > 0 && clientAddress) {
        return await createStatelessOrder();
      }
      if (!address) {
        return NextResponse.json({ error: "Please select a valid delivery address." }, { status: 400 });
      }

      const slot =
        (await prisma.deliverySlot.findFirst({
          where: { ...(slotId ? { id: slotId } : {}), isActive: true },
          orderBy: { displayOrder: "asc" },
        })) || null;
      if (!slot) {
        return await createStatelessOrder();
      }

      const cartItems = await prisma.cartItem.findMany({
        where: { userId: user.id },
        include: {
          product: {
            include: {
              images: { orderBy: { displayOrder: "asc" } },
              bulkTiers: { orderBy: { minQty: "asc" } },
            },
          },
        },
      });

      if (cartItems.length === 0 && clientItems.length > 0) {
        return await createStatelessOrder();
      }
      if (cartItems.length === 0) {
        return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
      }

    let subtotal = 0;
    let retailTotal = 0;

    for (const item of cartItems) {
      if (!item.product.isAvailable || item.product.stock < item.quantity) {
        return NextResponse.json(
          { error: `${item.product.name} does not have enough stock (${item.product.stock} available).` },
          { status: 400 }
        );
      }
      const pricing = calculateEffectiveUnitPrice(
        item.product,
        user,
        item.quantity,
        isB2BAccount ? hotelPrices[item.productId] ?? null : null
      );
      subtotal += pricing.unitPrice * item.quantity;
      retailTotal += item.product.b2cPrice * item.quantity;
    }

    const discount = Math.max(0, retailTotal - subtotal);
    const b2cQuote = !isB2BAccount
      ? await calculateB2CRoadDistanceAndCharge({
          deliveryLat: deliveryLat ?? (address as { lat?: number | null })?.lat ?? null,
          deliveryLng: deliveryLng ?? (address as { lng?: number | null })?.lng ?? null,
          subtotal,
          fallbackSlotCharge: slot.deliveryCharge,
          fallbackFreeAbove: slot.freeDeliveryAbove,
        })
      : null;
    if (b2cQuote?.outsideRadius) {
      return NextResponse.json(
        { error: "Selected delivery address is outside our B2C delivery radius." },
        { status: 400 }
      );
    }
    const deliveryCharge = isB2BAccount
      ? 0
      : (b2cQuote?.deliveryCharge ??
        (subtotal >= slot.freeDeliveryAbove ? 0 : slot.deliveryCharge));
    const taxAmount = Math.round((subtotal * (settings?.taxRatePercent ?? 0)) / 100);
    const totalAmount = subtotal + deliveryCharge + taxAmount;

    const orderNumber = generateOrderNumber();
    const deliveryDate = isB2BAccount
      ? "Admin Controlled Dispatch"
      : getNextDayDateString();
    const deliverySlotLabel = isB2BAccount
      ? "Direct B2B Order (Admin Dispatched)"
      : slot.label;
    const billingStatus =
      billingMethod === "CREDIT" ? "CREDIT_OUTSTANDING" : "PENDING";

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          buyerAccountType: isApprovedB2B ? "B2B" : "B2C",
          status: "PLACED",
          paymentMethod,
          paymentStatus: isCod ? "PENDING" : "PENDING",
          billingMethod,
          billingStatus,
          placementLat,
          placementLng,
          deliveryLat: deliveryLat ?? (address as { lat?: number | null })?.lat ?? null,
          deliveryLng: deliveryLng ?? (address as { lng?: number | null })?.lng ?? null,
          distanceKm: b2cQuote?.distanceKm ?? null,
          deliveryRuleVersion: b2cQuote?.ruleVersion ?? null,
          acceptedAt: null,
          subtotal,
          discount,
          deliveryCharge,
          taxAmount,
          totalAmount,
          addressSnapshot: JSON.stringify(address),
          deliveryDate,
          deliverySlotLabel,
          expectedDeliveryTime: isB2BAccount ? null : slot.endTime,
          idempotencyKey,
          items: {
            create: cartItems.map((item) => {
              const pricing = calculateEffectiveUnitPrice(
                item.product,
                user,
                item.quantity,
                isB2BAccount ? hotelPrices[item.productId] ?? null : null
              );
              return {
                productId: item.productId,
                productName: item.product.name,
                productImage: item.product.images[0]?.url || "/images/products/tomato.svg",
                unit: item.product.unit,
                quantity: item.quantity,
                unitPrice: pricing.unitPrice,
                lineTotal: pricing.unitPrice * item.quantity,
              };
            }),
          },
          statusHistory: {
            create: [
              {
                status: "PLACED",
                note: isCod
                  ? "Order placed via B2B Pay Later / COD"
                  : "Order initiated, awaiting payment confirmation",
                updatedBy: "SYSTEM",
              },
            ],
          },
          payment: {
            create: {
              gateway: isCod ? "COD" : "RAZORPAY",
              amount: totalAmount,
              status: "PENDING",
              method: paymentMethod,
            },
          },
        },
        include: { items: true, payment: true },
      });

      if (isCod) {
        // Atomically deduct stock, record InventorySale + InventoryLedger, create invoice, clear cart
        for (const item of cartItems) {
          const qty = roundQty(item.quantity);
          const atomic = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: qty } },
            data: {
              stock: { decrement: qty },
              totalSoldBase: { increment: qty },
            },
          });
          if (atomic.count === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${item.product.name}`);
          }
          const updatedProd = await tx.product.findUniqueOrThrow({
            where: { id: item.productId },
          });
          const previousStock = roundQty(updatedProd.stock + qty);
          const updatedStock = roundQty(updatedProd.stock);
          const pricing = calculateEffectiveUnitPrice(item.product, user, qty);

          await tx.inventorySale.create({
            data: {
              productId: item.productId,
              orderId: created.id,
              customerName: user.name,
              salesQty: qty,
              salesUnit: updatedProd.salesUnit || updatedProd.unit,
              sellingPrice: pricing.unitPrice,
              totalAmount: roundQty(pricing.unitPrice * qty),
              notes: `Customer Order ${created.orderNumber}`,
              createdBy: user.name,
            },
          });

          await tx.inventoryLedger.create({
            data: {
              transactionCode: generateLedgerCode("SALE"),
              productId: item.productId,
              transactionType: "SALE",
              quantity: qty,
              originalUnit: updatedProd.salesUnit || updatedProd.unit,
              convertedQty: -qty,
              previousStock,
              updatedStock,
              referenceId: created.id,
              notes: `Customer Order ${created.orderNumber}`,
              actorName: user.name,
              actorId: user.id,
            },
          });
        }
        await tx.invoice.create({
          data: {
            invoiceNumber: generateInvoiceNumber(),
            orderId: created.id,
            subtotal,
            taxAmount,
            deliveryCharge,
            totalAmount,
            gstNumber: user.businessProfile?.gstNumber || null,
          },
        });
        await tx.cartItem.deleteMany({ where: { userId: user.id } });
        await tx.notification.create({
          data: {
            forAdmin: true,
            type: "ORDER",
            title: `New ${created.buyerAccountType} Order ${created.orderNumber}`,
            message: `${user.name} placed an order of ₹${totalAmount} via COD.`,
            link: `/admin?tab=orders`,
          },
        });
      }

      return created;
    });

    if (isCod) {
      await createAndPushNotification({
        userId: user.id,
        forAdmin: false,
        type: "ORDER",
        title: `Order ${order.orderNumber} Confirmed!`,
        message: `Your order of ₹${totalAmount} is placed for ${order.deliveryDate} (${order.deliverySlotLabel}).`,
        link: `/track/${order.orderNumber}`,
        data: { orderNumber: order.orderNumber },
      });

      await appendS3Order({
        id: order.id,
        orderNumber: order.orderNumber,
        userId: user.id,
        buyerAccountType: order.buyerAccountType,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        subtotal: order.subtotal,
        discount: order.discount,
        deliveryCharge: order.deliveryCharge,
        taxAmount: order.taxAmount,
        totalAmount: order.totalAmount,
        addressSnapshot: order.addressSnapshot,
        deliveryDate: order.deliveryDate,
        deliverySlotLabel: order.deliverySlotLabel,
        items: order.items.map((it) => ({
          id: it.id,
          productId: it.productId,
          productName: it.productName,
          unit: it.unit,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          lineTotal: it.lineTotal,
        })),
        statusHistory: [
          {
            id: `sh-${order.orderNumber}-0`,
            status: order.status,
            note: "Order placed",
            updatedBy: user.name || "Customer",
            createdAt: new Date().toISOString(),
          },
        ],
        user: {
          id: user.id,
          name: user.name || "Customer",
          mobile: user.mobile || "",
          email: user.email || null,
          accountType: order.buyerAccountType,
          businessProfile: null,
        },
        payment: order.payment
          ? {
              id: order.payment.id,
              gateway: order.payment.gateway,
              gatewayOrderId: order.payment.gatewayOrderId,
              gatewayPaymentId: order.payment.gatewayPaymentId,
              amount: order.payment.amount,
              status: order.payment.status,
              createdAt: new Date().toISOString(),
            }
          : null,
        invoice: null,
        riderAssignment: null,
        createdAt: new Date().toISOString(),
      }).catch(() => {});

      return NextResponse.json({
        ok: true,
        requiresPayment: false,
        order,
      });
    }

    // Online payment via Razorpay if configured
    const keyId = (
      process.env.RAZORPAY_KEY_ID ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      ""
    ).trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();

    if (keyId && keySecret) {
      try {
        const amountPaise = Math.max(100, Math.round(totalAmount * 100));
        const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const rpOrder = await razorpay.orders.create({
          amount: amountPaise,
          currency: "INR",
          receipt: order.orderNumber,
        });

        await prisma.payment.update({
          where: { orderId: order.id },
          data: { gatewayOrderId: rpOrder.id },
        });

        await appendS3Order({
          id: order.id,
          orderNumber: order.orderNumber,
          userId: user.id,
          buyerAccountType: order.buyerAccountType,
          status: order.status,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          subtotal: order.subtotal,
          discount: order.discount,
          deliveryCharge: order.deliveryCharge,
          taxAmount: order.taxAmount,
          totalAmount: order.totalAmount,
          addressSnapshot: order.addressSnapshot,
          deliveryDate: order.deliveryDate,
          deliverySlotLabel: order.deliverySlotLabel,
          items: order.items.map((it) => ({
            id: it.id,
            productId: it.productId,
            productName: it.productName,
            unit: it.unit,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            lineTotal: it.lineTotal,
          })),
          statusHistory: [
            {
              id: `sh-${order.orderNumber}-0`,
              status: order.status,
              note: "Order initiated, awaiting Razorpay payment",
              updatedBy: user.name || "Customer",
              createdAt: new Date().toISOString(),
            },
          ],
          user: {
            id: user.id,
            name: user.name || "Customer",
            mobile: user.mobile || "",
            email: user.email || null,
            accountType: order.buyerAccountType,
            businessProfile: null,
          },
          payment: {
            id: order.payment?.id || `pay-${order.orderNumber}`,
            gateway: "RAZORPAY",
            gatewayOrderId: rpOrder.id,
            gatewayPaymentId: null,
            amount: order.totalAmount,
            status: "PENDING",
            createdAt: new Date().toISOString(),
          },
          invoice: null,
          riderAssignment: null,
          createdAt: new Date().toISOString(),
        }).catch(() => {});

        console.info("[orders/POST] Razorpay DB order created", {
          orderNumber: order.orderNumber,
          rpOrderId: rpOrder.id,
          amountPaise,
          paymentMethod,
        });

        return NextResponse.json({
          ok: true,
          requiresPayment: true,
          gatewayMode: "RAZORPAY",
          razorpayKeyId: keyId,
          razorpayOrderId: rpOrder.id,
          amount: rpOrder.amount,
          order,
        });
      } catch (rpErr) {
        console.error("[orders/POST] Razorpay create order error (DB)", {
          orderNumber: order.orderNumber,
          message: rpErr instanceof Error ? rpErr.message : String(rpErr),
        });
        return NextResponse.json(
          { error: "Payment gateway initialization failed. Please verify Razorpay keys and retry." },
          { status: 502 }
        );
      }
    }

    // Sandbox test gateway when Razorpay keys are not yet configured in .env
    const sandboxOrderId = `order_sandbox_${order.orderNumber}`;
    await prisma.payment.update({
      where: { orderId: order.id },
      data: { gatewayOrderId: sandboxOrderId, gateway: "SANDBOX" },
    });

    return NextResponse.json({
      ok: true,
      requiresPayment: true,
      gatewayMode: "SANDBOX",
      razorpayOrderId: sandboxOrderId,
      amount: Math.round(totalAmount * 100),
      order,
    });
    } catch (dbErr) {
      if (clientItems.length > 0) {
        return await createStatelessOrder();
      }
      throw dbErr;
    }
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json({ error: "Failed to place order." }, { status: 500 });
  }
}
