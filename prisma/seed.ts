import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding THE VEGGIES database...");

  // 1. Store Settings
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      cutoffTime: "21:00",
      nextDayEnabled: true,
      taxRatePercent: 0,
      b2bOrderBeforeApproval: false,
      heroTitle: "Fresh Today, Delivered Tomorrow.",
      heroSubtitle:
        "Farm-fresh vegetables for your home, restaurant, hotel and catering needs.",
      aboutText:
        "THE VEGGIES connects local farms directly with households (B2C) and restaurants, hotels, and caterers (B2B). Every order is hand-sorted, hygienically packed, and delivered fresh the next morning.",
    },
  });

  // 2. Delivery Slots
  const existingSlots = await prisma.deliverySlot.count();
  if (existingSlots === 0) {
    await prisma.deliverySlot.createMany({
      data: [
        {
          label: "Morning Slot (6:00 AM - 9:00 AM)",
          startTime: "06:00",
          endTime: "09:00",
          deliveryCharge: 20,
          freeDeliveryAbove: 500,
          isActive: true,
          displayOrder: 1,
        },
        {
          label: "Mid-Morning Slot (9:00 AM - 12:00 PM)",
          startTime: "09:00",
          endTime: "12:00",
          deliveryCharge: 20,
          freeDeliveryAbove: 500,
          isActive: true,
          displayOrder: 2,
        },
        {
          label: "Evening Slot (4:00 PM - 7:00 PM)",
          startTime: "16:00",
          endTime: "19:00",
          deliveryCharge: 25,
          freeDeliveryAbove: 700,
          isActive: true,
          displayOrder: 3,
        },
      ],
    });
  }

  // 3. Users (Admin, B2C Ravi Kumar, Approved B2B Spice Garden, Pending B2B Royal Caterers)
  const adminEmail = process.env.ADMIN_EMAIL || "admin@theveggies.in";
  const adminMobile = process.env.ADMIN_MOBILE || "9999999999";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@Veggies2026";
  const adminHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "THE VEGGIES Admin",
      email: adminEmail,
      mobile: adminMobile,
      passwordHash: adminHash,
      accountType: "B2C",
      role: "ADMIN",
      businessStatus: "NONE",
    },
  });

  const customerHash = await bcrypt.hash("Veggies@123", 10);

  const ravi = await prisma.user.upsert({
    where: { mobile: "9876543210" },
    update: {},
    create: {
      name: "Ravi Kumar",
      email: "ravi@example.com",
      mobile: "9876543210",
      passwordHash: customerHash,
      accountType: "B2C",
      role: "CUSTOMER",
      businessStatus: "NONE",
      addresses: {
        create: [
          {
            label: "Home",
            fullName: "Ravi Kumar",
            mobile: "9876543210",
            houseNo: "Flat 302",
            street: "Sai Residency",
            area: "Miyapur",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "500049",
            instructions: "Ring bell twice",
            isDefault: true,
          },
        ],
      },
    },
    include: { addresses: true },
  });

  const spiceGarden = await prisma.user.upsert({
    where: { mobile: "9876500001" },
    update: {},
    create: {
      name: "Mohd Ibrahim Patel",
      email: "hotel@spicegarden.in",
      mobile: "9876500001",
      passwordHash: customerHash,
      accountType: "B2B",
      role: "CUSTOMER",
      businessStatus: "APPROVED",
      businessProfile: {
        create: {
          businessName: "Spice Garden Restaurant & Hotel",
          businessType: "Restaurant",
          contactPerson: "Mohd Ibrahim Patel",
          gstNumber: "36AABCS1429B1Z5",
          businessAddress: "Plot 45, Madhapur Main Road, Hyderabad - 500081",
          allowPayLater: true,
        },
      },
      addresses: {
        create: [
          {
            label: "Kitchen Dock",
            fullName: "Mohd Ibrahim Patel",
            mobile: "9876500001",
            houseNo: "Plot 45",
            street: "Madhapur Main Road",
            area: "Madhapur",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "500081",
            instructions: "Deliver at kitchen back gate before 8 AM",
            isDefault: true,
          },
        ],
      },
    },
  });

  await prisma.user.upsert({
    where: { mobile: "9876500002" },
    update: {},
    create: {
      name: "Royal Grand Caterers",
      email: "caterers@royal.in",
      mobile: "9876500002",
      passwordHash: customerHash,
      accountType: "B2B",
      role: "CUSTOMER",
      businessStatus: "PENDING",
      businessProfile: {
        create: {
          businessName: "Royal Grand Caterers",
          businessType: "Caterer",
          contactPerson: "Suresh Reddy",
          gstNumber: "36AAACR8899K1Z2",
          businessAddress: "Road No 12, Banjara Hills, Hyderabad - 500034",
          allowPayLater: false,
        },
      },
      addresses: {
        create: [
          {
            label: "Central Kitchen",
            fullName: "Suresh Reddy",
            mobile: "9876500002",
            houseNo: "8-2-686",
            street: "Road No 12",
            area: "Banjara Hills",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "500034",
            isDefault: true,
          },
        ],
      },
    },
  });

  // 4. Categories
  const categoryData = [
    {
      name: "Leafy Vegetables",
      slug: "leafy-vegetables",
      description: "Freshly harvested spinach, coriander, fenugreek, and greens.",
      imageUrl: "/images/categories/leafy.jpg",
      displayOrder: 1,
    },
    {
      name: "Root Vegetables",
      slug: "root-vegetables",
      description: "Farm-fresh carrots, potatoes, onions, beetroot, and radish.",
      imageUrl: "/images/categories/root.jpg",
      displayOrder: 2,
    },
    {
      name: "Gourds",
      slug: "gourds",
      description: "Tender bottle gourd, ridge gourd, and bitter gourd.",
      imageUrl: "/images/categories/gourds.jpg",
      displayOrder: 3,
    },
    {
      name: "Exotic Vegetables",
      slug: "exotic-vegetables",
      description: "Broccoli, bell peppers, button mushrooms, and salad greens.",
      imageUrl: "/images/categories/exotic.jpg",
      displayOrder: 4,
    },
    {
      name: "Fruits",
      slug: "fruits",
      description: "Naturally ripened bananas, apples, and pomegranates.",
      imageUrl: "/images/categories/fruits.jpg",
      displayOrder: 5,
    },
    {
      name: "Herbs & Spices",
      slug: "herbs-spices",
      description: "Aromatic ginger, garlic, green chillies, and fresh mint.",
      imageUrl: "/images/categories/herbs.jpg",
      displayOrder: 6,
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categoryData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
      },
      create: cat,
    });
    categoryMap[cat.slug] = saved.id;
  }

  // 5. Products
  const products = [
    {
      name: "Tomato",
      slug: "tomato",
      categorySlug: "root-vegetables",
      description: "Fresh, firm and farm-sourced tomatoes rich in taste and freshness.",
      unit: "kg",
      b2cPrice: 32,
      b2bPrice: 28,
      stock: 500,
      image: "/images/products/tomato.svg",
      isFeatured: true,
      isBestSeller: true,
      isTodaySpecial: true,
      bulkTiers: [
        { minQty: 25, pricePerUnit: 26 },
        { minQty: 50, pricePerUnit: 24 },
      ],
    },
    {
      name: "Onion",
      slug: "onion",
      categorySlug: "root-vegetables",
      description: "Premium Nashik red onions, dry-cured and sorted for daily kitchen use.",
      unit: "kg",
      b2cPrice: 28,
      b2bPrice: 24,
      stock: 800,
      image: "/images/products/onion.svg",
      isFeatured: true,
      isBestSeller: true,
      bulkTiers: [
        { minQty: 25, pricePerUnit: 22 },
        { minQty: 50, pricePerUnit: 20 },
      ],
    },
    {
      name: "Potato",
      slug: "potato",
      categorySlug: "root-vegetables",
      description: "Washed, thin-skinned farm potatoes ideal for curries, fries, and bulk cooking.",
      unit: "kg",
      b2cPrice: 26,
      b2bPrice: 22,
      stock: 1000,
      image: "/images/products/potato.svg",
      isFeatured: true,
      isBestSeller: true,
      bulkTiers: [{ minQty: 50, pricePerUnit: 20 }],
    },
    {
      name: "Spinach",
      slug: "spinach",
      categorySlug: "leafy-vegetables",
      description: "Crisp, tender green palak leaves harvested early morning and triple-sorted.",
      unit: "kg",
      b2cPrice: 36,
      b2bPrice: 30,
      stock: 200,
      image: "/images/products/spinach.svg",
      isFeatured: true,
      isFreshArrival: true,
      bulkTiers: [{ minQty: 15, pricePerUnit: 28 }],
    },
    {
      name: "Coriander",
      slug: "coriander",
      categorySlug: "leafy-vegetables",
      description: "Fragrant fresh coriander bunches with roots intact for longer shelf life.",
      unit: "bunch",
      b2cPrice: 24,
      b2bPrice: 18,
      stock: 300,
      image: "/images/products/coriander.svg",
      isFeatured: true,
      isTodaySpecial: true,
      bulkTiers: [{ minQty: 20, pricePerUnit: 16 }],
    },
    {
      name: "Fenugreek",
      slug: "fenugreek",
      categorySlug: "leafy-vegetables",
      description: "Fresh tender methi bunches, rich in aroma and free from chemical sprays.",
      unit: "bunch",
      b2cPrice: 28,
      b2bPrice: 22,
      stock: 180,
      image: "/images/products/fenugreek.svg",
      isFreshArrival: true,
    },
    {
      name: "Amaranth",
      slug: "amaranth",
      categorySlug: "leafy-vegetables",
      description: "Nutritious red and green amaranth (thotakura) bunches picked daily.",
      unit: "bunch",
      b2cPrice: 26,
      b2bPrice: 20,
      stock: 150,
      image: "/images/products/amaranth.svg",
    },
    {
      name: "Ooty Carrot",
      slug: "ooty-carrot",
      categorySlug: "root-vegetables",
      description: "Sweet, crunchy bright orange carrots sourced directly from hill farms.",
      unit: "kg",
      b2cPrice: 54,
      b2bPrice: 46,
      stock: 300,
      image: "/images/products/carrot.svg",
      isFeatured: true,
      isBestSeller: true,
      bulkTiers: [{ minQty: 20, pricePerUnit: 42 }],
    },
    {
      name: "Beetroot",
      slug: "beetroot",
      categorySlug: "root-vegetables",
      description: "Deep-red, earthy beetroots ideal for salads, juices, and commercial kitchens.",
      unit: "kg",
      b2cPrice: 42,
      b2bPrice: 35,
      stock: 220,
      image: "/images/products/beetroot.svg",
    },
    {
      name: "White Radish",
      slug: "white-radish",
      categorySlug: "root-vegetables",
      description: "Crisp white mooli radishes harvested fresh with green tops.",
      unit: "kg",
      b2cPrice: 34,
      b2bPrice: 28,
      stock: 160,
      image: "/images/products/radish.svg",
    },
    {
      name: "Bottle Gourd",
      slug: "bottle-gourd",
      categorySlug: "gourds",
      description: "Tender, seedless lauki/sorakaya perfect for light everyday meals.",
      unit: "piece",
      b2cPrice: 30,
      b2bPrice: 24,
      stock: 240,
      image: "/images/products/bottle-gourd.svg",
      isFeatured: true,
    },
    {
      name: "Ridge Gourd",
      slug: "ridge-gourd",
      categorySlug: "gourds",
      description: "Fresh tender turai/beerakaya directly from local growers.",
      unit: "kg",
      b2cPrice: 48,
      b2bPrice: 40,
      stock: 180,
      image: "/images/products/ridge-gourd.svg",
    },
    {
      name: "Bitter Gourd",
      slug: "bitter-gourd",
      categorySlug: "gourds",
      description: "Farm-fresh green karela sorted for uniform size and crispness.",
      unit: "kg",
      b2cPrice: 52,
      b2bPrice: 44,
      stock: 150,
      image: "/images/products/bitter-gourd.svg",
    },
    {
      name: "Broccoli",
      slug: "broccoli",
      categorySlug: "exotic-vegetables",
      description: "Tight, vibrant green florets packed cold for maximum freshness.",
      unit: "piece",
      b2cPrice: 75,
      b2bPrice: 60,
      stock: 120,
      image: "/images/products/broccoli.svg",
      isFeatured: true,
      isFreshArrival: true,
      isTodaySpecial: true,
    },
    {
      name: "Yellow Bell Pepper",
      slug: "yellow-bell-pepper",
      categorySlug: "exotic-vegetables",
      description: "Thick-walled, sweet yellow capsicum for salads, grilling, and wok dishes.",
      unit: "kg",
      b2cPrice: 140,
      b2bPrice: 115,
      stock: 90,
      image: "/images/products/bell-pepper.svg",
    },
    {
      name: "Red Capsicum",
      slug: "red-capsicum",
      categorySlug: "exotic-vegetables",
      description: "Crisp, glossy red bell peppers ideal for continental and Asian menus.",
      unit: "kg",
      b2cPrice: 145,
      b2bPrice: 118,
      stock: 90,
      image: "/images/products/red-capsicum.svg",
    },
    {
      name: "Button Mushroom",
      slug: "button-mushroom",
      categorySlug: "exotic-vegetables",
      description: "Fresh white button mushrooms, hygienically punnet-packed.",
      unit: "pack",
      b2cPrice: 55,
      b2bPrice: 45,
      stock: 140,
      image: "/images/products/mushroom.svg",
      isBestSeller: true,
    },
    {
      name: "Robusta Banana",
      slug: "robusta-banana",
      categorySlug: "fruits",
      description: "Naturally ripened, sweet Robusta bananas.",
      unit: "dozen",
      b2cPrice: 55,
      b2bPrice: 45,
      stock: 250,
      image: "/images/products/banana.svg",
      isFeatured: true,
    },
    {
      name: "Shimla Apple",
      slug: "shimla-apple",
      categorySlug: "fruits",
      description: "Crisp, juicy Himalayan apples sorted for grade A quality.",
      unit: "kg",
      b2cPrice: 160,
      b2bPrice: 138,
      stock: 180,
      image: "/images/products/apple.svg",
      isTodaySpecial: true,
    },
    {
      name: "Pomegranate",
      slug: "pomegranate",
      categorySlug: "fruits",
      description: "Ruby-red Bhagwa pomegranates packed with sweet arils.",
      unit: "kg",
      b2cPrice: 150,
      b2bPrice: 128,
      stock: 140,
      image: "/images/products/pomegranate.svg",
    },
    {
      name: "Fresh Ginger",
      slug: "fresh-ginger",
      categorySlug: "herbs-spices",
      description: "Aromatic, fibrous-low washed ginger roots.",
      unit: "kg",
      b2cPrice: 110,
      b2bPrice: 92,
      stock: 220,
      image: "/images/products/ginger.svg",
      isBestSeller: true,
    },
    {
      name: "Desi Garlic",
      slug: "desi-garlic",
      categorySlug: "herbs-spices",
      description: "Strong-flavored whole desi garlic bulbs.",
      unit: "kg",
      b2cPrice: 180,
      b2bPrice: 155,
      stock: 200,
      image: "/images/products/garlic.svg",
    },
    {
      name: "Green Chilli",
      slug: "green-chilli",
      categorySlug: "herbs-spices",
      description: "Crisp, spicy Guntur green chillies.",
      unit: "kg",
      b2cPrice: 65,
      b2bPrice: 52,
      stock: 250,
      image: "/images/products/green-chilli.svg",
      isFreshArrival: true,
    },
    {
      name: "Fresh Mint",
      slug: "fresh-mint",
      categorySlug: "herbs-spices",
      description: "Cooling aromatic pudina bunches.",
      unit: "bunch",
      b2cPrice: 18,
      b2bPrice: 14,
      stock: 280,
      image: "/images/products/mint.svg",
    },
  ];

  const productMap: Record<string, { id: string; b2cPrice: number; b2bPrice: number; image: string; unit: string; name: string }> = {};
  for (const p of products) {
    const saved = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        categoryId: categoryMap[p.categorySlug],
        name: p.name,
        slug: p.slug,
        description: p.description,
        unit: p.unit,
        b2cPrice: p.b2cPrice,
        b2bPrice: p.b2bPrice,
        stock: p.stock,
        isAvailable: true,
        isFeatured: Boolean(p.isFeatured),
        isBestSeller: Boolean(p.isBestSeller),
        isFreshArrival: Boolean(p.isFreshArrival),
        isTodaySpecial: Boolean(p.isTodaySpecial),
        images: {
          create: [{ url: p.image, displayOrder: 0 }],
        },
        bulkTiers: p.bulkTiers
          ? { create: p.bulkTiers }
          : undefined,
      },
    });
    productMap[p.slug] = {
      id: saved.id,
      b2cPrice: saved.b2cPrice,
      b2bPrice: saved.b2bPrice,
      image: p.image,
      unit: saved.unit,
      name: saved.name,
    };
  }

  // 6. Seed Sample Orders matching UI reference (TVG842931, TVG841702, TVG840991)
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const raviAddr = ravi.addresses[0];
    const addrSnap = JSON.stringify(raviAddr);

    // Order 1: TVG842931 (Out for Delivery, ₹164)
    const tomato = productMap["tomato"];
    const onion = productMap["onion"];
    const potato = productMap["potato"];

    await prisma.order.create({
      data: {
        orderNumber: "TVG842931",
        userId: ravi.id,
        buyerAccountType: "B2C",
        status: "OUT_FOR_DELIVERY",
        paymentMethod: "UPI",
        paymentStatus: "PAID",
        subtotal: 144,
        discount: 0,
        deliveryCharge: 20,
        taxAmount: 0,
        totalAmount: 164,
        addressSnapshot: addrSnap,
        deliveryDate: "Thu, 28 Nov 2026",
        deliverySlotLabel: "Morning Slot (6:00 AM - 9:00 AM)",
        expectedDeliveryTime: "08:00 AM",
        deliveryNotes: "On the way to your address.",
        items: {
          create: [
            {
              productId: tomato.id,
              productName: tomato.name,
              productImage: tomato.image,
              unit: tomato.unit,
              quantity: 2,
              unitPrice: 32,
              lineTotal: 64,
            },
            {
              productId: onion.id,
              productName: onion.name,
              productImage: onion.image,
              unit: onion.unit,
              quantity: 1,
              unitPrice: 28,
              lineTotal: 28,
            },
            {
              productId: potato.id,
              productName: potato.name,
              productImage: potato.image,
              unit: potato.unit,
              quantity: 2,
              unitPrice: 26,
              lineTotal: 52,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: "PLACED", note: "Order placed by customer", updatedBy: "SYSTEM" },
            { status: "CONFIRMED", note: "Order confirmed by store", updatedBy: "ADMIN" },
            { status: "PACKED", note: "Freshly packed at Miyapur hub", updatedBy: "ADMIN" },
            {
              status: "OUT_FOR_DELIVERY",
              note: "On the way to your address.",
              updatedBy: "ADMIN",
            },
          ],
        },
        payment: {
          create: {
            gateway: "RAZORPAY",
            gatewayOrderId: "order_demo_842931",
            gatewayPaymentId: "pay_demo_842931",
            amount: 164,
            status: "PAID",
            method: "UPI",
          },
        },
        invoice: {
          create: {
            invoiceNumber: "INV-2026-84293",
            subtotal: 144,
            taxAmount: 0,
            deliveryCharge: 20,
            totalAmount: 164,
          },
        },
      },
    });

    // Order 2: TVG841702 (Delivered)
    const spinach = productMap["spinach"];
    await prisma.order.create({
      data: {
        orderNumber: "TVG841702",
        userId: ravi.id,
        buyerAccountType: "B2C",
        status: "DELIVERED",
        paymentMethod: "UPI",
        paymentStatus: "PAID",
        subtotal: 508,
        deliveryCharge: 20,
        totalAmount: 528,
        addressSnapshot: addrSnap,
        deliveryDate: "Wed, 20 Nov 2026",
        deliverySlotLabel: "Morning Slot (6:00 AM - 9:00 AM)",
        expectedDeliveryTime: "07:45 AM",
        items: {
          create: [
            {
              productId: spinach.id,
              productName: spinach.name,
              productImage: spinach.image,
              unit: spinach.unit,
              quantity: 4,
              unitPrice: 36,
              lineTotal: 144,
            },
            {
              productId: tomato.id,
              productName: tomato.name,
              productImage: tomato.image,
              unit: tomato.unit,
              quantity: 5,
              unitPrice: 32,
              lineTotal: 160,
            },
            {
              productId: onion.id,
              productName: onion.name,
              productImage: onion.image,
              unit: onion.unit,
              quantity: 4,
              unitPrice: 28,
              lineTotal: 112,
            },
            {
              productId: potato.id,
              productName: potato.name,
              productImage: potato.image,
              unit: potato.unit,
              quantity: 2,
              unitPrice: 26,
              lineTotal: 52,
            },
            {
              productId: productMap["coriander"].id,
              productName: "Coriander",
              productImage: productMap["coriander"].image,
              unit: "bunch",
              quantity: 2,
              unitPrice: 20,
              lineTotal: 40,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: "PLACED", note: "Order placed", updatedBy: "SYSTEM" },
            { status: "CONFIRMED", note: "Confirmed", updatedBy: "ADMIN" },
            { status: "PACKED", note: "Packed", updatedBy: "ADMIN" },
            { status: "OUT_FOR_DELIVERY", note: "Dispatched", updatedBy: "ADMIN" },
            { status: "DELIVERED", note: "Delivered to customer", updatedBy: "ADMIN" },
          ],
        },
        payment: {
          create: {
            gateway: "RAZORPAY",
            gatewayOrderId: "order_demo_841702",
            gatewayPaymentId: "pay_demo_841702",
            amount: 528,
            status: "PAID",
            method: "UPI",
          },
        },
        invoice: {
          create: {
            invoiceNumber: "INV-2026-84170",
            subtotal: 508,
            taxAmount: 0,
            deliveryCharge: 20,
            totalAmount: 528,
          },
        },
      },
    });

    // Order 3: B2B Order TVG840991 (Delivered) for Spice Garden
    await prisma.order.create({
      data: {
        orderNumber: "TVG840991",
        userId: spiceGarden.id,
        buyerAccountType: "B2B",
        status: "DELIVERED",
        paymentMethod: "COD",
        paymentStatus: "PAID",
        subtotal: 986,
        deliveryCharge: 0,
        totalAmount: 986,
        addressSnapshot: JSON.stringify({
          label: "Kitchen Dock",
          fullName: "Mohd Ibrahim Patel",
          mobile: "9876500001",
          houseNo: "Plot 45",
          street: "Madhapur Main Road",
          area: "Madhapur",
          city: "Hyderabad",
          state: "Telangana",
          pincode: "500081",
        }),
        deliveryDate: "Mon, 14 Nov 2026",
        deliverySlotLabel: "Morning Slot (6:00 AM - 9:00 AM)",
        expectedDeliveryTime: "06:30 AM",
        items: {
          create: [
            {
              productId: tomato.id,
              productName: tomato.name,
              productImage: tomato.image,
              unit: tomato.unit,
              quantity: 15,
              unitPrice: 28,
              lineTotal: 420,
            },
            {
              productId: onion.id,
              productName: onion.name,
              productImage: onion.image,
              unit: onion.unit,
              quantity: 15,
              unitPrice: 24,
              lineTotal: 360,
            },
            {
              productId: potato.id,
              productName: potato.name,
              productImage: potato.image,
              unit: potato.unit,
              quantity: 10,
              unitPrice: 20.6,
              lineTotal: 206,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: "PLACED", note: "B2B bulk order placed", updatedBy: "SYSTEM" },
            { status: "CONFIRMED", note: "Confirmed", updatedBy: "ADMIN" },
            { status: "PACKED", note: "Crates packed", updatedBy: "ADMIN" },
            { status: "OUT_FOR_DELIVERY", note: "Van dispatched", updatedBy: "ADMIN" },
            { status: "DELIVERED", note: "Signed at kitchen dock", updatedBy: "ADMIN" },
          ],
        },
        payment: {
          create: {
            gateway: "COD",
            amount: 986,
            status: "PAID",
            method: "COD",
          },
        },
        invoice: {
          create: {
            invoiceNumber: "INV-2026-84099",
            subtotal: 986,
            taxAmount: 0,
            deliveryCharge: 0,
            totalAmount: 986,
            gstNumber: "36AABCS1429B1Z5",
          },
        },
      },
    });
  }

  // 7. Seed Rider accounts & assignments
  const rider1 = await prisma.user.upsert({
    where: { mobile: "9876511111" },
    update: {},
    create: {
      name: "Vikram Singh",
      email: "vikram.rider@theveggies.in",
      mobile: "9876511111",
      passwordHash: customerHash,
      accountType: "B2C",
      role: "RIDER",
      businessStatus: "NONE",
      riderProfile: {
        create: {
          riderCode: "RDR-101",
          approvalStatus: "APPROVED",
          isOnline: true,
          vehicleType: "Electric Scooter",
          vehicleNumber: "TS09EV4421",
          vehicleModel: "Ather 450X",
          licenseNumber: "TS0920220045123",
          upiId: "vikram@upi",
          currentLat: 17.4948,
          currentLng: 78.3996,
          lastLocationAt: new Date(),
        },
      },
    },
    include: { riderProfile: true },
  });

  await prisma.user.upsert({
    where: { mobile: "9876522222" },
    update: {},
    create: {
      name: "Raju Kumar",
      email: "raju.rider@theveggies.in",
      mobile: "9876522222",
      passwordHash: customerHash,
      accountType: "B2C",
      role: "RIDER",
      businessStatus: "NONE",
      riderProfile: {
        create: {
          riderCode: "RDR-102",
          approvalStatus: "PENDING",
          isOnline: false,
          vehicleType: "Bike",
          vehicleNumber: "TS08AB1188",
          vehicleModel: "Hero Splendor",
        },
      },
    },
  });

  if (rider1.riderProfile) {
    const activeOrd = await prisma.order.findUnique({ where: { orderNumber: "TVG842931" } });
    if (activeOrd) {
      await prisma.riderAssignment.upsert({
        where: { orderId: activeOrd.id },
        update: {},
        create: {
          orderId: activeOrd.id,
          riderId: rider1.riderProfile.id,
          status: "ON_THE_WAY",
          pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
          deliveryOtp: "4829",
          qrVerified: true,
          pickedUpAt: new Date(),
        },
      });
    }

    const deliveredOrd = await prisma.order.findUnique({ where: { orderNumber: "TVG841702" } });
    if (deliveredOrd) {
      await prisma.riderAssignment.upsert({
        where: { orderId: deliveredOrd.id },
        update: {},
        create: {
          orderId: deliveredOrd.id,
          riderId: rider1.riderProfile.id,
          status: "DELIVERED",
          pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
          deliveryOtp: "9104",
          qrVerified: true,
          pickedUpAt: new Date(Date.now() - 86400000),
          deliveredAt: new Date(Date.now() - 82800000),
        },
      });

      const existingEarn = await prisma.riderEarning.count({
        where: { riderId: rider1.riderProfile.id },
      });
      if (existingEarn === 0) {
        await prisma.riderEarning.create({
          data: {
            riderId: rider1.riderProfile.id,
            orderId: deliveredOrd.id,
            orderNumber: deliveredOrd.orderNumber,
            amount: 85,
            incentive: 20,
            settlementStatus: "PAID",
          },
        });
      }
    }
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
