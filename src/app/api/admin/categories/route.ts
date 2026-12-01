import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";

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
    const count = await prisma.category.count();
    if (count === 0) {
      return NextResponse.json({ categories: getFallbackStore().categories });
    }
    const categories = await prisma.category.findMany({
      orderBy: { displayOrder: "asc" },
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json({ categories });
  } catch {
    return NextResponse.json({ categories: getFallbackStore().categories });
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
    return NextResponse.json({ category });
  } catch {
    const store = getFallbackStore();
    const category = {
      id: `cat-${Date.now()}`,
      name,
      slug,
      description: String(body.description || ""),
      imageUrl: String(body.imageUrl || "/images/categories/leafy.jpg"),
      displayOrder: Number(body.displayOrder || store.categories.length + 1),
      isActive: body.isActive !== false,
      _count: { products: 0 },
    };
    store.categories.push(category);
    return NextResponse.json({ category });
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
    return NextResponse.json({ category });
  } catch {
    const store = getFallbackStore();
    const cat = store.categories.find((c) => c.id === body.id);
    if (!cat) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    if (body.name !== undefined) cat.name = body.name;
    if (body.description !== undefined) cat.description = body.description;
    if (body.imageUrl !== undefined) cat.imageUrl = body.imageUrl;
    if (body.displayOrder !== undefined) cat.displayOrder = Number(body.displayOrder);
    if (body.isActive !== undefined) cat.isActive = Boolean(body.isActive);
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
    return NextResponse.json({ ok: true });
  } catch {
    const store = getFallbackStore();
    store.categories = store.categories.filter((c) => c.id !== id);
    return NextResponse.json({ ok: true });
  }
}
