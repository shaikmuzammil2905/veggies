import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateEffectiveUnitPrice } from "@/lib/pricing";

export const dynamic = "force-dynamic";

async function buildCartResponse(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { accountType: true, businessStatus: true },
  });

  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        include: {
          images: { orderBy: { displayOrder: "asc" } },
          bulkTiers: { orderBy: { minQty: "asc" } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const settings = await prisma.storeSettings.findUnique({
    where: { id: "default" },
  });
  const defaultSlot = await prisma.deliverySlot.findFirst({
    where: { isActive: true },
    orderBy: { displayOrder: "asc" },
  });

  let itemTotal = 0;
  let retailTotal = 0;

  const formattedItems = items.map((item) => {
    const pricing = calculateEffectiveUnitPrice(item.product, user, item.quantity);
    const lineTotal = pricing.unitPrice * item.quantity;
    const retailLine = item.product.b2cPrice * item.quantity;
    itemTotal += lineTotal;
    retailTotal += retailLine;

    return {
      id: item.id,
      productId: item.productId,
      slug: item.product.slug,
      name: item.product.name,
      unit: item.product.unit,
      stock: item.product.stock,
      isAvailable: item.product.isAvailable,
      image: item.product.images[0]?.url || "/images/products/tomato.svg",
      quantity: item.quantity,
      unitPrice: pricing.unitPrice,
      retailPrice: item.product.b2cPrice,
      isB2BApplied: pricing.isB2BApplied,
      tierApplied: pricing.tierApplied,
      lineTotal,
    };
  });

  const discount = Math.max(0, retailTotal - itemTotal);
  const freeAbove = defaultSlot?.freeDeliveryAbove ?? 500;
  const baseCharge = defaultSlot?.deliveryCharge ?? 20;
  const deliveryCharge = itemTotal === 0 || itemTotal >= freeAbove ? 0 : baseCharge;
  const taxRate = settings?.taxRatePercent ?? 0;
  const taxAmount = Math.round((itemTotal * taxRate) / 100);
  const totalPayable = itemTotal + deliveryCharge + taxAmount;

  return {
    items: formattedItems,
    summary: {
      itemCount: formattedItems.length,
      totalUnits: formattedItems.reduce((acc, i) => acc + i.quantity, 0),
      itemTotal,
      discount,
      deliveryCharge,
      freeDeliveryAbove: freeAbove,
      taxAmount,
      totalPayable,
    },
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({
      items: [],
      summary: {
        itemCount: 0,
        totalUnits: 0,
        itemTotal: 0,
        discount: 0,
        deliveryCharge: 0,
        freeDeliveryAbove: 500,
        taxAmount: 0,
        totalPayable: 0,
      },
    });
  }
  try {
    const cart = await buildCartResponse(user.id);
    return NextResponse.json(cart);
  } catch {
    return NextResponse.json({
      stateless: true,
      items: [],
      summary: {
        itemCount: 0,
        totalUnits: 0,
        itemTotal: 0,
        discount: 0,
        deliveryCharge: 0,
        freeDeliveryAbove: 500,
        taxAmount: 0,
        totalPayable: 0,
      },
    });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to add items to your cart." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const productId = String(body.productId || "");
    const quantity = Math.max(1, Math.floor(Number(body.quantity || 1)));
    const mode = body.mode === "set" ? "set" : "increment";

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      const total = await prisma.product.count();
      if (total === 0) return NextResponse.json({ ok: true, stateless: true });
      return NextResponse.json({ error: "Product is unavailable." }, { status: 400 });
    }
    if (!product.isAvailable) {
      return NextResponse.json({ error: "Product is unavailable." }, { status: 400 });
    }

    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });

    const nextQty = mode === "set" ? quantity : (existing?.quantity || 0) + quantity;
    if (nextQty > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} ${product.unit} available in stock.` },
        { status: 400 }
      );
    }

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.id, productId } },
      update: { quantity: nextQty },
      create: { userId: user.id, productId, quantity: nextQty },
    });

    const cart = await buildCartResponse(user.id);
    return NextResponse.json(cart);
  } catch (error) {
    console.warn("POST /api/cart stateless fallback:", error);
    return NextResponse.json({ ok: true, stateless: true });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const productId = String(body.productId || "");
    const quantity = Math.floor(Number(body.quantity || 0));

    if (quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
    } else {
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (!product) {
        const total = await prisma.product.count();
        if (total === 0) return NextResponse.json({ ok: true, stateless: true });
        return NextResponse.json({ error: "Product unavailable." }, { status: 400 });
      }
      if (!product.isAvailable) {
        return NextResponse.json({ error: "Product unavailable." }, { status: 400 });
      }
      if (quantity > product.stock) {
        return NextResponse.json(
          { error: `Only ${product.stock} ${product.unit} available in stock.` },
          { status: 400 }
        );
      }
      await prisma.cartItem.upsert({
        where: { userId_productId: { userId: user.id, productId } },
        update: { quantity },
        create: { userId: user.id, productId, quantity },
      });
    }

    const cart = await buildCartResponse(user.id);
    return NextResponse.json(cart);
  } catch (error) {
    console.warn("PATCH /api/cart stateless fallback:", error);
    return NextResponse.json({ ok: true, stateless: true });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const productId = req.nextUrl.searchParams.get("productId");
    if (productId) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
    } else {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id },
      });
    }

    const cart = await buildCartResponse(user.id);
    return NextResponse.json(cart);
  } catch {
    return NextResponse.json({ ok: true, stateless: true, items: [] });
  }
}
