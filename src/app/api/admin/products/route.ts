import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const products = await prisma.product.findMany({
    include: {
      category: true,
      images: { orderBy: { displayOrder: "asc" } },
      bulkTiers: { orderBy: { minQty: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const slug =
      String(body.slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      Math.floor(100 + Math.random() * 900);

    const imageUrls: string[] = Array.isArray(body.images) && body.images.length > 0
      ? body.images
      : [body.imageUrl || "/images/products/tomato.svg"];

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        categoryId: String(body.categoryId),
        description: String(body.description || "Fresh farm-sourced vegetable."),
        unit: String(body.unit || "kg"),
        b2cPrice: Number(body.b2cPrice || 0),
        b2bPrice: Number(body.b2bPrice || 0),
        stock: Number(body.stock ?? 100),
        isAvailable: body.isAvailable !== false,
        isFeatured: Boolean(body.isFeatured),
        isBestSeller: Boolean(body.isBestSeller),
        isFreshArrival: Boolean(body.isFreshArrival),
        isTodaySpecial: Boolean(body.isTodaySpecial),
        images: {
          create: imageUrls.map((url, idx) => ({ url, displayOrder: idx })),
        },
        bulkTiers:
          Array.isArray(body.bulkTiers) && body.bulkTiers.length > 0
            ? {
                create: body.bulkTiers.map((t: { minQty: number; pricePerUnit: number }) => ({
                  minQty: Number(t.minQty),
                  pricePerUnit: Number(t.pricePerUnit),
                })),
              }
            : undefined,
      },
      include: { category: true, images: true, bulkTiers: true },
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("POST /api/admin/products error:", error);
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Product ID required." }, { status: 400 });

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name: body.name,
        categoryId: body.categoryId,
        description: body.description,
        unit: body.unit,
        b2cPrice: body.b2cPrice !== undefined ? Number(body.b2cPrice) : undefined,
        b2bPrice: body.b2bPrice !== undefined ? Number(body.b2bPrice) : undefined,
        stock: body.stock !== undefined ? Number(body.stock) : undefined,
        isAvailable: body.isAvailable,
        isFeatured: body.isFeatured,
        isBestSeller: body.isBestSeller,
        isFreshArrival: body.isFreshArrival,
        isTodaySpecial: body.isTodaySpecial,
      },
      include: { category: true, images: true, bulkTiers: true },
    });

    if (Array.isArray(body.images) && body.images.length > 0) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      await prisma.productImage.createMany({
        data: (body.images as string[])
          .filter((u) => Boolean(u && u.trim()))
          .map((url, idx) => ({
            productId: id,
            url: url.trim(),
            displayOrder: idx,
          })),
      });
    } else if (body.imageUrl) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      await prisma.productImage.create({
        data: { productId: id, url: String(body.imageUrl), displayOrder: 0 },
      });
    }

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("PATCH /api/admin/products error:", error);
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Product ID required." }, { status: 400 });

  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
