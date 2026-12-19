import { PDF_CATEGORIES, PDF_PRODUCTS } from "./pdf-catalog";

export const FALLBACK_CATEGORIES = PDF_CATEGORIES.map((c) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  description: c.description,
  imageUrl: c.imageUrl,
  displayOrder: c.displayOrder,
  isActive: true,
  _count: {
    products: PDF_PRODUCTS.filter((p) => p.categoryId === c.id).length,
  },
}));

export const FALLBACK_PRODUCTS = PDF_PRODUCTS.map((p) => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  categoryId: p.categoryId,
  categorySlug: p.categorySlug,
  category: { id: p.categoryId, name: p.categoryName, slug: p.categorySlug },
  description: p.description,
  unit: p.unit,
  b2cPrice: p.b2cPrice,
  b2bPrice: p.b2bPrice,
  effectivePrice: p.b2cPrice,
  stock: p.stock,
  isAvailable: p.isAvailable,
  isFeatured: p.isFeatured,
  isBestSeller: p.isBestSeller,
  isFreshArrival: p.isFreshArrival,
  isTodaySpecial: p.isTodaySpecial,
  badges: "Farm Fresh,Triple Sorted,Quality Assured",
  primaryImage: p.primaryImage,
  images: [{ id: `${p.id}-img`, url: p.primaryImage, displayOrder: 0 }],
  bulkTiers: [
    { id: `${p.id}-t1`, minQty: 10, pricePerUnit: Math.max(12, Math.round(p.b2bPrice * 0.94)) },
    { id: `${p.id}-t2`, minQty: 25, pricePerUnit: Math.max(10, Math.round(p.b2bPrice * 0.88)) },
  ],
}));
