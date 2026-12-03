import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { recordAdminActivity } from "@/lib/admin-activity";

function revalidateStorefront() {
  try {
    revalidatePath("/home");
    revalidatePath("/categories");
    revalidatePath("/search");
  } catch {
    // ignore outside Next request context
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const count = await prisma.product.count();
    if (count === 0) {
      return NextResponse.json({ products: getFallbackStore().products });
    }
    const products = await prisma.product.findMany({
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        bulkTiers: { orderBy: { minQty: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ products: getFallbackStore().products });
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Product name is required." }, { status: 400 });
  }

  const slug =
    String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.floor(100 + Math.random() * 900);

  const imageUrls: string[] =
    Array.isArray(body.images) && body.images.length > 0
      ? body.images
      : [body.imageUrl || "/images/products/tomato.jpg"];

  try {
    // Resolve valid categoryId in Prisma (matching by id, slug, or first active category)
    const rawCat = String(body.categoryId || "");
    const resolvedCat =
      (await prisma.category.findFirst({
        where: { OR: [{ id: rawCat }, { slug: rawCat }] },
      })) || (await prisma.category.findFirst({ orderBy: { displayOrder: "asc" } }));

    if (!resolvedCat) {
      throw new Error("No category in DB");
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        categoryId: resolvedCat.id,
        description: String(body.description || "Fresh farm-sourced vegetable."),
        unit: String(body.unit || "kg"),
        b2cPrice: Number(body.b2cPrice || 0),
        b2bPrice: Number(body.b2bPrice || 0),
        stock: Number(body.stock ?? 100),
        isAvailable: body.isAvailable !== false,
        isFeatured: body.isFeatured !== false,
        isBestSeller: Boolean(body.isBestSeller),
        isFreshArrival: body.isFreshArrival !== false,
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

    recordAdminActivity({
      adminName: admin.name,
      action: "PRODUCT_ADDED",
      recordId: product.id,
      summary: `Added product "${product.name}" (B2C ₹${product.b2cPrice}, B2B ₹${product.b2bPrice}/${product.unit})`,
      newValue: product.name,
    });
    revalidateStorefront();
    return NextResponse.json({ product });
  } catch {
    const store = getFallbackStore();
    const cat =
      store.categories.find((c) => c.id === String(body.categoryId)) || store.categories[0];
    const id = `prod-${Date.now()}`;
    const newProd = {
      id,
      name,
      slug,
      categoryId: cat.id,
      description: String(body.description || "Fresh farm-sourced vegetable."),
      unit: String(body.unit || "kg"),
      b2cPrice: Number(body.b2cPrice || 0),
      b2bPrice: Number(body.b2bPrice || 0),
      stock: Number(body.stock ?? 100),
      isAvailable: body.isAvailable !== false,
      isFeatured: body.isFeatured !== false,
      isBestSeller: Boolean(body.isBestSeller),
      isFreshArrival: body.isFreshArrival !== false,
      isTodaySpecial: Boolean(body.isTodaySpecial),
      createdAt: new Date().toISOString(),
      category: { id: cat.id, name: cat.name, slug: cat.slug },
      images: imageUrls.map((url, idx) => ({ id: `${id}-img-${idx}`, url, displayOrder: idx })),
      bulkTiers: [],
    };
    store.products.unshift(newProd);
    recordAdminActivity({
      adminName: admin.name,
      action: "PRODUCT_ADDED",
      recordId: newProd.id,
      summary: `Added product "${newProd.name}" (B2C ₹${newProd.b2cPrice}, B2B ₹${newProd.b2bPrice}/${newProd.unit})`,
      newValue: newProd.name,
    });
    revalidateStorefront();
    return NextResponse.json({ product: newProd });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "Product ID required." }, { status: 400 });

  const patchFallback = () => {
    const store = getFallbackStore();
    const p = store.products.find((x) => x.id === id);
    if (!p) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const prevSummary = `₹${p.b2cPrice}/₹${p.b2bPrice}`;
    if (body.name !== undefined) p.name = String(body.name);
    if (body.categoryId !== undefined) {
      p.categoryId = String(body.categoryId);
      const c = store.categories.find((cat) => cat.id === p.categoryId);
      if (c) p.category = { id: c.id, name: c.name, slug: c.slug };
    }
    if (body.description !== undefined) p.description = String(body.description);
    if (body.unit !== undefined) p.unit = String(body.unit);
    if (body.b2cPrice !== undefined) p.b2cPrice = Number(body.b2cPrice);
    if (body.b2bPrice !== undefined) p.b2bPrice = Number(body.b2bPrice);
    if (body.stock !== undefined) p.stock = Number(body.stock);
    if (body.isAvailable !== undefined) p.isAvailable = Boolean(body.isAvailable);
    if (body.isFeatured !== undefined) p.isFeatured = Boolean(body.isFeatured);
    if (body.isBestSeller !== undefined) p.isBestSeller = Boolean(body.isBestSeller);
    if (body.isFreshArrival !== undefined) p.isFreshArrival = Boolean(body.isFreshArrival);
    if (body.isTodaySpecial !== undefined) p.isTodaySpecial = Boolean(body.isTodaySpecial);
    if (Array.isArray(body.images) && body.images.length > 0) {
      p.images = (body.images as string[]).map((url, idx) => ({
        id: `${id}-img-${idx}`,
        url: url.trim(),
        displayOrder: idx,
      }));
    } else if (body.imageUrl) {
      p.images = [{ id: `${id}-img-0`, url: String(body.imageUrl), displayOrder: 0 }];
    }
    recordAdminActivity({
      adminName: admin.name,
      action: "PRODUCT_EDITED",
      recordId: p.id,
      summary: `Updated product "${p.name}"`,
      previousValue: prevSummary,
      newValue: `₹${p.b2cPrice}/₹${p.b2bPrice}`,
    });
    revalidateStorefront();
    return NextResponse.json({ product: p });
  };

  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return patchFallback();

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

    recordAdminActivity({
      adminName: admin.name,
      action: "PRODUCT_EDITED",
      recordId: updated.id,
      summary: `Updated product "${updated.name}"`,
      previousValue: `₹${existing.b2cPrice}/₹${existing.b2bPrice}`,
      newValue: `₹${updated.b2cPrice}/₹${updated.b2bPrice}`,
    });
    revalidateStorefront();
    return NextResponse.json({ product: updated });
  } catch {
    return patchFallback();
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Product ID required." }, { status: 400 });

  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    await prisma.product.delete({ where: { id } });
    recordAdminActivity({
      adminName: admin.name,
      action: "PRODUCT_DELETED",
      recordId: id,
      summary: `Deleted product "${existing?.name || id}"`,
    });
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch {
    const store = getFallbackStore();
    store.products = store.products.filter((p) => p.id !== id);
    recordAdminActivity({
      adminName: admin.name,
      action: "PRODUCT_DELETED",
      recordId: id,
      summary: `Deleted product ${id}`,
    });
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  }
}
