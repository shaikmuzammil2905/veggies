import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { readS3Catalog, writeS3Catalog } from "@/lib/s3-catalog";

export const dynamic = "force-dynamic";

function revalidateStorefront() {
  try {
    revalidatePath("/home");
    revalidatePath("/categories");
  } catch {
    // ignore outside Next request context
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const categories = await prisma.category.findMany({
      orderBy: { displayOrder: "asc" },
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json(
      { categories },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    const s3 = await readS3Catalog();
    const categories = s3.categories.map((c) => ({
      ...c,
      _count: { products: s3.products.filter((p) => p.categoryId === c.id).length },
    }));
    return NextResponse.json(
      { categories },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const name = String(body.name || "").trim();
  const slug =
    String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.floor(10 + Math.random() * 90);

  try {
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: String(body.description || ""),
        imageUrl: String(body.imageUrl || "/images/categories/leafy.jpg"),
        displayOrder: Number(body.displayOrder || 0),
        isActive: body.isActive !== false,
      },
    });
    revalidateStorefront();
    return NextResponse.json({ category });
  } catch {
    const s3 = await readS3Catalog();
    const category = {
      id: `cat-${Date.now()}`,
      name,
      slug,
      description: String(body.description || ""),
      imageUrl: String(body.imageUrl || "/images/categories/leafy.jpg"),
      displayOrder: Number(body.displayOrder || s3.categories.length + 1),
      isActive: body.isActive !== false,
    };
    s3.categories.push(category);
    await writeS3Catalog(s3);
    revalidateStorefront();
    return NextResponse.json({ category: { ...category, _count: { products: 0 } } });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Category ID required." }, { status: 400 });

  try {
    const category = await prisma.category.update({
      where: { id: body.id },
      data: {
        name: body.name,
        description: body.description,
        imageUrl: body.imageUrl,
        displayOrder: body.displayOrder !== undefined ? Number(body.displayOrder) : undefined,
        isActive: body.isActive,
      },
    });
    // Also sync to S3 catalog so storefront stays consistent
    try {
      const s3 = await readS3Catalog();
      const cat = s3.categories.find((c) => c.id === body.id);
      if (cat) {
        if (body.name !== undefined) cat.name = body.name;
        if (body.description !== undefined) cat.description = body.description;
        if (body.imageUrl !== undefined) cat.imageUrl = body.imageUrl;
        if (body.displayOrder !== undefined) cat.displayOrder = Number(body.displayOrder);
        if (body.isActive !== undefined) cat.isActive = Boolean(body.isActive);
        await writeS3Catalog(s3);
      }
    } catch {
      // ignore S3 sync error
    }
    revalidateStorefront();
    return NextResponse.json({ category });
  } catch {
    const s3 = await readS3Catalog();
    const cat = s3.categories.find((c) => c.id === body.id);
    if (!cat) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    if (body.name !== undefined) cat.name = body.name;
    if (body.description !== undefined) cat.description = body.description;
    if (body.imageUrl !== undefined) cat.imageUrl = body.imageUrl;
    if (body.displayOrder !== undefined) cat.displayOrder = Number(body.displayOrder);
    if (body.isActive !== undefined) cat.isActive = Boolean(body.isActive);
    await writeS3Catalog(s3);
    revalidateStorefront();
    return NextResponse.json({ category: cat });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Category ID required." }, { status: 400 });

  try {
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        { error: "Cannot delete category that still has products. Disable it or move products first." },
        { status: 400 }
      );
    }
    await prisma.category.delete({ where: { id } });
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch {
    const s3 = await readS3Catalog();
    const prodCount = s3.products.filter((p) => p.categoryId === id).length;
    if (prodCount > 0) {
      return NextResponse.json(
        { error: "Cannot delete category that still has products. Disable it or move products first." },
        { status: 400 }
      );
    }
    s3.categories = s3.categories.filter((c) => c.id !== id);
    await writeS3Catalog(s3);
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  }
}
