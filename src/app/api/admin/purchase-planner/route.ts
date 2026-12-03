import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

export interface PurchasePlanEntry {
  id: string;
  vegetable: string;
  requiredQty: number;
  purchasedQty: number;
  unit: string;
  supplier: string;
  pricePerUnit: number;
  status: "Pending" | "Purchased";
  purchaseDate: string;
}

const g = globalThis as unknown as {
  __veggiesPurchasePlans?: PurchasePlanEntry[];
};

function getPurchaseEntries(): PurchasePlanEntry[] {
  if (!g.__veggiesPurchasePlans) {
    g.__veggiesPurchasePlans = [
      {
        id: "pur-1",
        vegetable: "Fresh Tomatoes",
        requiredQty: 103,
        purchasedQty: 103,
        unit: "kg",
        supplier: "Fresh Mart Traders",
        pricePerUnit: 28,
        status: "Purchased",
        purchaseDate: new Date().toISOString().slice(0, 10),
      },
      {
        id: "pur-2",
        vegetable: "Red Onions",
        requiredQty: 64,
        purchasedQty: 60,
        unit: "kg",
        supplier: "Green Suppliers",
        pricePerUnit: 30,
        status: "Pending",
        purchaseDate: "",
      },
      {
        id: "pur-3",
        vegetable: "Washed Potatoes",
        requiredQty: 54,
        purchasedQty: 54,
        unit: "kg",
        supplier: "Veggie Hub",
        pricePerUnit: 22,
        status: "Purchased",
        purchaseDate: new Date().toISOString().slice(0, 10),
      },
    ];
  }
  return g.__veggiesPurchasePlans;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const dateRange = req.nextUrl.searchParams.get("range") || "ALL";
  const hotelFilter = req.nextUrl.searchParams.get("hotel") || "ALL";
  const vegFilter = req.nextUrl.searchParams.get("vegetable") || "ALL";
  const fromDate = req.nextUrl.searchParams.get("from") || "";
  const toDate = req.nextUrl.searchParams.get("to") || "";

  let rawOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    deliveryDate: string;
    createdAt: string | Date;
    user: {
      name: string;
      businessProfile?: { businessName: string } | null;
    };
    items: Array<{
      productName: string;
      quantity: number;
      unit: string;
    }>;
  }> = [];

  try {
    const dbCount = await prisma.order.count();
    if (dbCount > 0) {
      rawOrders = await prisma.order.findMany({
        where: { status: { not: "CANCELLED" } },
        include: {
          user: {
            select: {
              name: true,
              businessProfile: { select: { businessName: true } },
            },
          },
          items: { select: { productName: true, quantity: true, unit: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      rawOrders = getFallbackStore().orders;
    }
  } catch {
    rawOrders = getFallbackStore().orders;
  }

  // Date filtering
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yestStr = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const filteredOrders = rawOrders.filter((o) => {
    const hotelName = o.user?.businessProfile?.businessName || o.user?.name || "Customer";
    if (hotelFilter !== "ALL" && hotelName !== hotelFilter) return false;
    const ordDate = new Date(o.createdAt);
    const ordStr = ordDate.toISOString().slice(0, 10);
    if (dateRange === "TODAY" && ordStr !== todayStr && o.deliveryDate !== todayStr) return false;
    if (dateRange === "YESTERDAY" && ordStr !== yestStr && o.deliveryDate !== yestStr)
      return false;
    if (dateRange === "LAST_7_DAYS" && ordDate < weekAgo) return false;
    if (dateRange === "THIS_MONTH" && ordDate < monthStart) return false;
    if (dateRange === "CUSTOM") {
      if (fromDate && ordStr < fromDate) return false;
      if (toDate && ordStr > toDate) return false;
    }
    return true;
  });

  const hotelsSet = new Set<string>();
  const vegMap = new Map<
    string,
    {
      vegetable: string;
      unit: string;
      totalRequired: number;
      hotels: Set<string>;
      breakdown: Array<{
        hotelName: string;
        orderNumber: string;
        quantity: number;
        unit: string;
        date: string;
        status: string;
      }>;
    }
  >();

  const purchases = getPurchaseEntries();

  for (const ord of filteredOrders) {
    const hotelName = ord.user?.businessProfile?.businessName || ord.user?.name || "Customer";
    hotelsSet.add(hotelName);
    for (const item of ord.items) {
      if (vegFilter !== "ALL" && item.productName !== vegFilter) continue;
      const key = item.productName;
      const existing = vegMap.get(key) || {
        vegetable: item.productName,
        unit: item.unit,
        totalRequired: 0,
        hotels: new Set<string>(),
        breakdown: [],
      };
      existing.totalRequired += Number(item.quantity || 0);
      existing.hotels.add(hotelName);
      existing.breakdown.push({
        hotelName,
        orderNumber: ord.orderNumber,
        quantity: Number(item.quantity || 0),
        unit: item.unit,
        date: ord.deliveryDate || new Date(ord.createdAt).toISOString().slice(0, 10),
        status: ord.status,
      });
      vegMap.set(key, existing);
    }
  }

  const consolidated = Array.from(vegMap.values()).map((v) => {
    const pur = purchases.find(
      (p) => p.vegetable.toLowerCase() === v.vegetable.toLowerCase()
    );
    return {
      vegetable: v.vegetable,
      unit: v.unit,
      totalRequired: v.totalRequired,
      hotelCount: v.hotels.size,
      purchaseStatus: pur?.status || "Pending",
      breakdown: v.breakdown,
    };
  });

  const totalRequiredQty = consolidated.reduce((s, v) => s + v.totalRequired, 0);
  const pendingPurchases = consolidated.filter((v) => v.purchaseStatus === "Pending").length;
  const completedPurchases = consolidated.filter((v) => v.purchaseStatus === "Purchased").length;

  const allHotels = Array.from(
    new Set(
      rawOrders.map((o) => o.user?.businessProfile?.businessName || o.user?.name || "Customer")
    )
  );
  const allVegetables = Array.from(
    new Set(rawOrders.flatMap((o) => o.items.map((i) => i.productName)))
  );

  return NextResponse.json({
    stats: {
      totalOrders: filteredOrders.length,
      totalHotels: hotelsSet.size,
      totalVegetables: consolidated.length,
      totalRequiredQty,
      pendingPurchases,
      completedPurchases,
    },
    consolidated,
    purchases,
    filters: {
      hotels: allHotels,
      vegetables: allVegetables,
    },
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const entries = getPurchaseEntries();
  const entry: PurchasePlanEntry = {
    id: `pur-${Date.now()}`,
    vegetable: String(body.vegetable || "Tomato").trim(),
    requiredQty: Number(body.requiredQty || 0),
    purchasedQty: Number(body.purchasedQty || 0),
    unit: String(body.unit || "kg").trim(),
    supplier: String(body.supplier || "Local Mandi").trim(),
    pricePerUnit: Number(body.pricePerUnit || 0),
    status: body.status === "Purchased" ? "Purchased" : "Pending",
    purchaseDate:
      body.status === "Purchased"
        ? String(body.purchaseDate || new Date().toISOString().slice(0, 10))
        : String(body.purchaseDate || ""),
  };
  entries.unshift(entry);
  return NextResponse.json({ ok: true, entry });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const entries = getPurchaseEntries();
  const target = entries.find((e) => e.id === body.id);
  if (!target) return NextResponse.json({ error: "Purchase entry not found." }, { status: 404 });

  if (body.vegetable !== undefined) target.vegetable = String(body.vegetable);
  if (body.requiredQty !== undefined) target.requiredQty = Number(body.requiredQty);
  if (body.purchasedQty !== undefined) target.purchasedQty = Number(body.purchasedQty);
  if (body.unit !== undefined) target.unit = String(body.unit);
  if (body.supplier !== undefined) target.supplier = String(body.supplier);
  if (body.pricePerUnit !== undefined) target.pricePerUnit = Number(body.pricePerUnit);
  if (body.status !== undefined) {
    target.status = body.status === "Purchased" ? "Purchased" : "Pending";
    if (target.status === "Purchased" && !target.purchaseDate) {
      target.purchaseDate = new Date().toISOString().slice(0, 10);
    }
  }
  if (body.purchaseDate !== undefined) target.purchaseDate = String(body.purchaseDate);

  return NextResponse.json({ ok: true, entry: target });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required." }, { status: 400 });
  g.__veggiesPurchasePlans = getPurchaseEntries().filter((e) => e.id !== id);
  return NextResponse.json({ ok: true });
}
