import { PrismaClient } from "@prisma/client";
import { PDF_CATEGORIES, PDF_PRODUCTS } from "../src/lib/pdf-catalog";

const prisma = new PrismaClient();

async function main() {
  console.log("Wiping dummy orders, assignments, and old products...");
  await prisma.orderItem.deleteMany({});
  await prisma.orderStatusHistory.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.invoice.deleteMany({});
  await prisma.riderAssignment.deleteMany({});
  await prisma.riderEarning.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.cartItem.deleteMany({});
  await prisma.wishlistItem.deleteMany({});
  await prisma.productImage.deleteMany({});
  await prisma.bulkPricingTier.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});

  for (const cat of PDF_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
        isActive: true,
      },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
        isActive: true,
      },
    });
  }

  for (const prod of PDF_PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        name: prod.name,
        categoryId: prod.categoryId,
        description: prod.description,
        unit: prod.unit,
        b2cPrice: prod.b2cPrice,
        b2bPrice: prod.b2bPrice,
        stock: prod.stock,
        isAvailable: prod.isAvailable,
        isFeatured: prod.isFeatured,
        isBestSeller: prod.isBestSeller,
        isFreshArrival: prod.isFreshArrival,
        isTodaySpecial: prod.isTodaySpecial,
      },
      create: {
        id: prod.id,
        name: prod.name,
        slug: prod.slug,
        categoryId: prod.categoryId,
        description: prod.description,
        unit: prod.unit,
        b2cPrice: prod.b2cPrice,
        b2bPrice: prod.b2bPrice,
        stock: prod.stock,
        isAvailable: prod.isAvailable,
        isFeatured: prod.isFeatured,
        isBestSeller: prod.isBestSeller,
        isFreshArrival: prod.isFreshArrival,
        isTodaySpecial: prod.isTodaySpecial,
        images: {
          create: [{ url: prod.primaryImage, displayOrder: 0 }],
        },
      },
    });
  }

  console.log(
    `Done! Seeded ${PDF_CATEGORIES.length} categories and ${PDF_PRODUCTS.length} PDF products.`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
