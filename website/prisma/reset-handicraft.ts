import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const HANDICRAFT_CATEGORIES = [
  {
    name: "Handicraft Raw Materials",
    slug: "handicraft-raw-materials",
    description: "Bulk natural fibers, clay, resin, beads, and artisan raw supplies.",
    imageUrl: "/images/logo.png",
    displayOrder: 1,
  },
  {
    name: "Woven & Bamboo Crafts",
    slug: "woven-bamboo-crafts",
    description: "Handwoven baskets, bamboo trays, and cane craft items.",
    imageUrl: "/images/logo.png",
    displayOrder: 2,
  },
  {
    name: "Clay & Terracotta Pottery",
    slug: "clay-terracotta-pottery",
    description: "Traditional handcrafted terracotta pots, diyas, and ceramic ware.",
    imageUrl: "/images/logo.png",
    displayOrder: 3,
  },
  {
    name: "Brass & Metalware",
    slug: "brass-metalware",
    description: "Artisan brass lamps, bells, and decorative metal handicrafts.",
    imageUrl: "/images/logo.png",
    displayOrder: 4,
  },
  {
    name: "Woodcraft & Carvings",
    slug: "woodcraft-carvings",
    description: "Hand-carved wooden decor, boxes, and artisan sculptures.",
    imageUrl: "/images/logo.png",
    displayOrder: 5,
  },
  {
    name: "Decorative & Festive",
    slug: "decorative-festive",
    description: "Handcrafted torans, wall hangings, and seasonal craft pieces.",
    imageUrl: "/images/logo.png",
    displayOrder: 6,
  },
];

async function main() {
  console.log("Resetting old fruit & vegetable demo inventory data...");

  // Clear transactional & catalog records while preserving users, auth, addresses, and settings
  await prisma.inventoryLedger.deleteMany({});
  await prisma.inventorySale.deleteMany({});
  await prisma.inventoryPurchase.deleteMany({});
  await prisma.orderStatusHistory.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.invoice.deleteMany({});
  await prisma.riderAssignment.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.cartItem.deleteMany({});
  await prisma.wishlistItem.deleteMany({});
  await prisma.bulkPricingTier.deleteMany({});
  await prisma.productImage.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});

  // Seed clean handicraft categories (zero products, zero stock)
  for (const cat of HANDICRAFT_CATEGORIES) {
    await prisma.category.create({
      data: {
        ...cat,
        isActive: true,
      },
    });
  }

  // Update store settings branding copy to Handicraft Goods
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      heroTitle: "Authentic Handicrafts, Direct From Artisans.",
      heroSubtitle:
        "Handcrafted goods & raw materials for homes, boutiques, hotels, and wholesale buyers.",
      aboutText:
        "Handicraft Inventory & Storefront delivers quality-assured artisan handicrafts and bulk craft materials across India.",
    },
    update: {
      heroTitle: "Authentic Handicrafts, Direct From Artisans.",
      heroSubtitle:
        "Handcrafted goods & raw materials for homes, boutiques, hotels, and wholesale buyers.",
      aboutText:
        "Handicraft Inventory & Storefront delivers quality-assured artisan handicrafts and bulk craft materials across India.",
    },
  });

  console.log("Handicraft reset complete: 6 categories created, 0 demo products, 0 stock.");
}

main()
  .catch((e) => {
    console.error("Reset failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
