import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from "./fallback-catalog";

export interface FallbackProductItem {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  stock: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isFreshArrival: boolean;
  isTodaySpecial: boolean;
  createdAt: string;
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; displayOrder: number }>;
  bulkTiers: Array<{ id: string; minQty: number; pricePerUnit: number }>;
}

const g = globalThis as unknown as {
  __veggiesFallbackOps?: {
    categories: Array<{
      id: string;
      name: string;
      slug: string;
      description: string;
      imageUrl: string;
      displayOrder: number;
      isActive: boolean;
      _count: { products: number };
    }>;
    products: FallbackProductItem[];
    users: Array<{
      id: string;
      name: string;
      email: string;
      mobile: string;
      accountType: "B2C" | "B2B";
      role: string;
      businessStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
      isBlocked: boolean;
      createdAt: string;
      businessProfile: {
        businessName: string;
        businessType: string;
        contactPerson: string;
        gstNumber: string | null;
        businessAddress: string;
        allowPayLater: boolean;
      } | null;
      _count: { orders: number };
    }>;
    orders: Array<{
      id: string;
      orderNumber: string;
      userId: string;
      buyerAccountType: "B2C" | "B2B";
      status: string;
      paymentMethod: string;
      paymentStatus: string;
      subtotal: number;
      deliveryCharge: number;
      discountAmount: number;
      totalAmount: number;
      deliverySlot: string;
      deliveryDate: string;
      expectedDeliveryTime: string;
      deliveryNotes: string;
      deliveryAddressSnapshot: string;
      createdAt: string;
      user: {
        id: string;
        name: string;
        mobile: string;
        email: string;
        accountType: "B2C" | "B2B";
        businessProfile: { businessName: string } | null;
      };
      items: Array<{
        id: string;
        productId: string;
        productName: string;
        unit: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
      }>;
      statusHistory: Array<{
        id: string;
        status: string;
        note: string;
        updatedBy: string;
        createdAt: string;
      }>;
      payment: {
        id: string;
        method: string;
        status: string;
        amount: number;
        transactionRef: string;
        createdAt: string;
      } | null;
      invoice: {
        id: string;
        invoiceNumber: string;
        totalAmount: number;
        createdAt: string;
      } | null;
    }>;
    riders: Array<{
      id: string;
      userId: string;
      riderCode: string;
      username?: string;
      passwordPlain?: string;
      approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
      isOnline: boolean;
      vehicleType: string;
      vehicleNumber: string;
      vehicleModel: string | null;
      licenseNumber: string | null;
      upiId: string | null;
      currentLat: number | null;
      currentLng: number | null;
      lastLocationAt: string | null;
      user: { id: string; name: string; mobile: string; email: string | null; isBlocked: boolean };
      assignments: Array<{ id: string; status: string; order: { orderNumber: string; totalAmount: number } }>;
      earnings: Array<{ amount: number; incentive: number; settlementStatus: string }>;
    }>;
    assignments: Array<{
      id: string;
      orderId: string;
      riderId: string;
      status: string;
      pickupLocation: string;
      pickupCode: string | null;
      deliveryOtp: string | null;
      qrVerified: boolean;
      failureReason: string | null;
      remarks: string | null;
      assignedAt: string;
      pickedUpAt: string | null;
      deliveredAt: string | null;
    }>;
    earnings: Array<{
      id: string;
      riderId: string;
      orderId: string;
      orderNumber: string;
      amount: number;
      incentive: number;
      settlementStatus: "PENDING" | "PAID";
      createdAt: string;
    }>;
  };
};

function initStore() {
  if (g.__veggiesFallbackOps) return g.__veggiesFallbackOps;

  const now = Date.now();
  const day = 86400000;

  const categories = FALLBACK_CATEGORIES.map((c) => ({ ...c }));
  const products: FallbackProductItem[] = FALLBACK_PRODUCTS.map((p, idx) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    categoryId: p.category.id,
    description: p.description,
    unit: p.unit,
    b2cPrice: p.b2cPrice,
    b2bPrice: p.b2bPrice,
    stock: 120 - idx * 3,
    isAvailable: true,
    isFeatured: Boolean(p.isFeatured),
    isBestSeller: Boolean(p.isBestSeller),
    isFreshArrival: Boolean(p.isFreshArrival),
    isTodaySpecial: Boolean(p.isTodaySpecial),
    createdAt: new Date(now - (idx + 1) * day).toISOString(),
    category: {
      id: p.category.id,
      name: p.category.name,
      slug: p.category.slug,
    },
    images: p.images.map((im, i) => ({
      id: `${p.id}-img-${i}`,
      url: im.url,
      displayOrder: i,
    })),
    bulkTiers: (p.bulkTiers || []).map((t, i) => ({
      id: `${p.id}-tier-${i}`,
      minQty: t.minQty,
      pricePerUnit: t.pricePerUnit,
    })),
  }));

  const users = [
    {
      id: "demo-b2c",
      name: "Ravi Kumar",
      email: "ravi@example.com",
      mobile: "9876543210",
      accountType: "B2C" as const,
      role: "CUSTOMER",
      businessStatus: "NONE" as const,
      isBlocked: false,
      createdAt: new Date(now - 5 * day).toISOString(),
      businessProfile: null,
      _count: { orders: 2 },
    },
    {
      id: "demo-b2b",
      name: "Mohd Ibrahim Patel",
      email: "hotel@spicegarden.in",
      mobile: "9876500001",
      accountType: "B2B" as const,
      role: "CUSTOMER",
      businessStatus: "APPROVED" as const,
      isBlocked: false,
      createdAt: new Date(now - 12 * day).toISOString(),
      businessProfile: {
        businessName: "Spice Garden Restaurant & Hotel",
        businessType: "Restaurant",
        contactPerson: "Mohd Ibrahim Patel",
        gstNumber: "36AABCS1429B1Z5",
        businessAddress: "Plot 45, Madhapur Main Road, Hyderabad - 500081",
        allowPayLater: true,
      },
      _count: { orders: 2 },
    },
    {
      id: "demo-b2b-pending",
      name: "Royal Grand Caterers",
      email: "caterers@royal.in",
      mobile: "9876500002",
      accountType: "B2B" as const,
      role: "CUSTOMER",
      businessStatus: "PENDING" as const,
      isBlocked: false,
      createdAt: new Date(now - 1 * day).toISOString(),
      businessProfile: {
        businessName: "Royal Grand Caterers",
        businessType: "Caterer",
        contactPerson: "Suresh Reddy",
        gstNumber: "36AAACR8899K1Z2",
        businessAddress: "Road No 12, Banjara Hills, Hyderabad - 500034",
        allowPayLater: false,
      },
      _count: { orders: 0 },
    },
  ];

  const orders = [
    {
      id: "ord-tvg-842931",
      orderNumber: "TVG842931",
      userId: "demo-b2c",
      buyerAccountType: "B2C" as const,
      status: "OUT_FOR_DELIVERY",
      paymentMethod: "UPI",
      paymentStatus: "PAID",
      subtotal: 410,
      deliveryCharge: 20,
      discountAmount: 0,
      totalAmount: 430,
      deliverySlot: "Morning Slot (6:00 AM - 9:00 AM)",
      deliveryDate: new Date(now).toISOString().slice(0, 10),
      expectedDeliveryTime: "7:45 AM",
      deliveryNotes: "Fresh morning batch",
      deliveryAddressSnapshot: JSON.stringify({
        addressLine1: "Flat 302, Green Park Residency",
        area: "Miyapur",
        city: "Hyderabad",
        pincode: "500049",
      }),
      createdAt: new Date(now - 2 * 3600000).toISOString(),
      user: {
        id: "demo-b2c",
        name: "Ravi Kumar",
        mobile: "9876543210",
        email: "ravi@example.com",
        accountType: "B2C" as const,
        businessProfile: null,
      },
      items: [
        { id: "oi-1", productId: "prod-tomato", productName: "Fresh Tomatoes", unit: "kg", quantity: 3, unitPrice: 36, totalPrice: 108 },
        { id: "oi-2", productId: "prod-onion", productName: "Red Onions", unit: "kg", quantity: 4, unitPrice: 42, totalPrice: 168 },
        { id: "oi-3", productId: "prod-potato", productName: "Washed Potatoes", unit: "kg", quantity: 4, unitPrice: 33.5, totalPrice: 134 },
      ],
      statusHistory: [
        { id: "sh-1", status: "PLACED", note: "Order placed", updatedBy: "Customer", createdAt: new Date(now - 3 * 3600000).toISOString() },
        { id: "sh-2", status: "OUT_FOR_DELIVERY", note: "Rider Vikram Singh on the way", updatedBy: "Admin", createdAt: new Date(now - 1 * 3600000).toISOString() },
      ],
      payment: {
        id: "pay-1",
        method: "UPI",
        status: "PAID",
        amount: 430,
        transactionRef: "UPI-TVG842931",
        createdAt: new Date(now - 2 * 3600000).toISOString(),
      },
      invoice: {
        id: "inv-1",
        invoiceNumber: "INV-2026-842931",
        totalAmount: 430,
        createdAt: new Date(now - 2 * 3600000).toISOString(),
      },
    },
    {
      id: "ord-tvg-841702",
      orderNumber: "TVG841702",
      userId: "demo-b2b",
      buyerAccountType: "B2B" as const,
      status: "DELIVERED",
      paymentMethod: "PAY_LATER",
      paymentStatus: "PAID",
      subtotal: 4850,
      deliveryCharge: 0,
      discountAmount: 150,
      totalAmount: 4700,
      deliverySlot: "Morning Slot (6:00 AM - 9:00 AM)",
      deliveryDate: new Date(now - day).toISOString().slice(0, 10),
      expectedDeliveryTime: "7:15 AM",
      deliveryNotes: "Kitchen back gate",
      deliveryAddressSnapshot: JSON.stringify({
        addressLine1: "Plot 45, Madhapur Main Road",
        area: "Madhapur",
        city: "Hyderabad",
        pincode: "500081",
      }),
      createdAt: new Date(now - day).toISOString(),
      user: {
        id: "demo-b2b",
        name: "Mohd Ibrahim Patel",
        mobile: "9876500001",
        email: "hotel@spicegarden.in",
        accountType: "B2B" as const,
        businessProfile: { businessName: "Spice Garden Restaurant & Hotel" },
      },
      items: [
        { id: "oi-4", productId: "prod-tomato", productName: "Fresh Tomatoes", unit: "kg", quantity: 50, unitPrice: 30, totalPrice: 1500 },
        { id: "oi-5", productId: "prod-onion", productName: "Red Onions", unit: "kg", quantity: 60, unitPrice: 35, totalPrice: 2100 },
        { id: "oi-6", productId: "prod-potato", productName: "Washed Potatoes", unit: "kg", quantity: 50, unitPrice: 25, totalPrice: 1250 },
      ],
      statusHistory: [
        { id: "sh-3", status: "PLACED", note: "B2B bulk order placed", updatedBy: "Spice Garden", createdAt: new Date(now - day - 3600000).toISOString() },
        { id: "sh-4", status: "DELIVERED", note: "Delivered with OTP", updatedBy: "Vikram Singh", createdAt: new Date(now - day + 7200000).toISOString() },
      ],
      payment: {
        id: "pay-2",
        method: "PAY_LATER",
        status: "PAID",
        amount: 4700,
        transactionRef: "NEFT-SG-841702",
        createdAt: new Date(now - day).toISOString(),
      },
      invoice: {
        id: "inv-2",
        invoiceNumber: "INV-2026-841702",
        totalAmount: 4700,
        createdAt: new Date(now - day).toISOString(),
      },
    },
    {
      id: "ord-tvg-840519",
      orderNumber: "TVG840519",
      userId: "demo-b2c",
      buyerAccountType: "B2C" as const,
      status: "DELIVERED",
      paymentMethod: "COD",
      paymentStatus: "PAID",
      subtotal: 640,
      deliveryCharge: 0,
      discountAmount: 0,
      totalAmount: 640,
      deliverySlot: "Evening Slot (4:00 PM - 7:00 PM)",
      deliveryDate: new Date(now - 2 * day).toISOString().slice(0, 10),
      expectedDeliveryTime: "5:30 PM",
      deliveryNotes: "Call on arrival",
      deliveryAddressSnapshot: JSON.stringify({
        addressLine1: "Flat 302, Green Park Residency",
        area: "Miyapur",
        city: "Hyderabad",
        pincode: "500049",
      }),
      createdAt: new Date(now - 2 * day).toISOString(),
      user: {
        id: "demo-b2c",
        name: "Ravi Kumar",
        mobile: "9876543210",
        email: "ravi@example.com",
        accountType: "B2C" as const,
        businessProfile: null,
      },
      items: [
        { id: "oi-7", productId: "prod-broccoli", productName: "Fresh Broccoli", unit: "kg", quantity: 2, unitPrice: 120, totalPrice: 240 },
        { id: "oi-8", productId: "prod-coriander", productName: "Coriander Bunch", unit: "bunch", quantity: 10, unitPrice: 20, totalPrice: 200 },
        { id: "oi-9", productId: "prod-carrot", productName: "Ooty Carrots", unit: "kg", quantity: 4, unitPrice: 50, totalPrice: 200 },
      ],
      statusHistory: [
        { id: "sh-5", status: "DELIVERED", note: "Delivered cleanly", updatedBy: "Vikram Singh", createdAt: new Date(now - 2 * day + 3600000).toISOString() },
      ],
      payment: {
        id: "pay-3",
        method: "COD",
        status: "PAID",
        amount: 640,
        transactionRef: "COD-840519",
        createdAt: new Date(now - 2 * day).toISOString(),
      },
      invoice: {
        id: "inv-3",
        invoiceNumber: "INV-2026-840519",
        totalAmount: 640,
        createdAt: new Date(now - 2 * day).toISOString(),
      },
    },
    {
      id: "ord-tvg-839104",
      orderNumber: "TVG839104",
      userId: "demo-b2b",
      buyerAccountType: "B2B" as const,
      status: "CONFIRMED",
      paymentMethod: "UPI",
      paymentStatus: "PAID",
      subtotal: 3200,
      deliveryCharge: 0,
      discountAmount: 0,
      totalAmount: 3200,
      deliverySlot: "Morning Slot (6:00 AM - 9:00 AM)",
      deliveryDate: new Date(now).toISOString().slice(0, 10),
      expectedDeliveryTime: "8:00 AM",
      deliveryNotes: "Pack in crates",
      deliveryAddressSnapshot: JSON.stringify({
        addressLine1: "Plot 45, Madhapur Main Road",
        area: "Madhapur",
        city: "Hyderabad",
        pincode: "500081",
      }),
      createdAt: new Date(now - 4 * 3600000).toISOString(),
      user: {
        id: "demo-b2b",
        name: "Mohd Ibrahim Patel",
        mobile: "9876500001",
        email: "hotel@spicegarden.in",
        accountType: "B2B" as const,
        businessProfile: { businessName: "Spice Garden Restaurant & Hotel" },
      },
      items: [
        { id: "oi-10", productId: "prod-spinach", productName: "Fresh Spinach (Palak)", unit: "bunch", quantity: 80, unitPrice: 20, totalPrice: 1600 },
        { id: "oi-11", productId: "prod-tomato", productName: "Fresh Tomatoes", unit: "kg", quantity: 50, unitPrice: 32, totalPrice: 1600 },
      ],
      statusHistory: [
        { id: "sh-6", status: "PLACED", note: "Order placed", updatedBy: "Spice Garden", createdAt: new Date(now - 4 * 3600000).toISOString() },
        { id: "sh-7", status: "CONFIRMED", note: "Confirmed for packing", updatedBy: "Admin", createdAt: new Date(now - 3 * 3600000).toISOString() },
      ],
      payment: {
        id: "pay-4",
        method: "UPI",
        status: "PAID",
        amount: 3200,
        transactionRef: "UPI-839104",
        createdAt: new Date(now - 4 * 3600000).toISOString(),
      },
      invoice: {
        id: "inv-4",
        invoiceNumber: "INV-2026-839104",
        totalAmount: 3200,
        createdAt: new Date(now - 4 * 3600000).toISOString(),
      },
    },
  ];

  const riders = [
    {
      id: "rp-101",
      userId: "demo-rider",
      riderCode: "RDR-101",
      approvalStatus: "APPROVED" as const,
      isOnline: true,
      vehicleType: "Electric Scooter",
      vehicleNumber: "TS09EV4421",
      vehicleModel: "Ather 450X",
      licenseNumber: "TS0920220045123",
      upiId: "vikram@upi",
      currentLat: 17.4948,
      currentLng: 78.3996,
      lastLocationAt: new Date(now).toISOString(),
      user: {
        id: "demo-rider",
        name: "Vikram Singh",
        mobile: "9876511111",
        email: "vikram.rider@theveggies.in",
        isBlocked: false,
      },
      assignments: [
        { id: "asg-1", status: "ON_THE_WAY", order: { orderNumber: "TVG842931", totalAmount: 430 } },
        { id: "asg-2", status: "DELIVERED", order: { orderNumber: "TVG841702", totalAmount: 4700 } },
        { id: "asg-3", status: "DELIVERED", order: { orderNumber: "TVG840519", totalAmount: 640 } },
      ],
      earnings: [
        { amount: 85, incentive: 20, settlementStatus: "PAID" },
        { amount: 55, incentive: 15, settlementStatus: "PENDING" },
      ],
    },
    {
      id: "rp-102",
      userId: "demo-rider-2",
      riderCode: "RDR-102",
      approvalStatus: "PENDING" as const,
      isOnline: false,
      vehicleType: "Bike",
      vehicleNumber: "TS08AB1188",
      vehicleModel: "Hero Splendor",
      licenseNumber: "TS0820210099111",
      upiId: "raju@upi",
      currentLat: null,
      currentLng: null,
      lastLocationAt: null,
      user: {
        id: "demo-rider-2",
        name: "Raju Kumar",
        mobile: "9876522222",
        email: "raju.rider@theveggies.in",
        isBlocked: false,
      },
      assignments: [],
      earnings: [],
    },
  ];

  const assignments = [
    {
      id: "asg-1",
      orderId: "ord-tvg-842931",
      riderId: "rp-101",
      status: "ON_THE_WAY",
      pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
      pickupCode: "PK-8429",
      deliveryOtp: "4829",
      qrVerified: true,
      failureReason: null,
      remarks: null,
      assignedAt: new Date(now - 2 * 3600000).toISOString(),
      pickedUpAt: new Date(now - 1 * 3600000).toISOString(),
      deliveredAt: null,
    },
    {
      id: "asg-2",
      orderId: "ord-tvg-841702",
      riderId: "rp-101",
      status: "DELIVERED",
      pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
      pickupCode: "PK-8417",
      deliveryOtp: "9104",
      qrVerified: true,
      failureReason: null,
      remarks: null,
      assignedAt: new Date(now - day - 3600000).toISOString(),
      pickedUpAt: new Date(now - day).toISOString(),
      deliveredAt: new Date(now - day + 3600000).toISOString(),
    },
    {
      id: "asg-3",
      orderId: "ord-tvg-840519",
      riderId: "rp-101",
      status: "DELIVERED",
      pickupLocation: "The Veggies Hub, Miyapur, Hyderabad",
      pickupCode: "PK-8405",
      deliveryOtp: "3312",
      qrVerified: true,
      failureReason: null,
      remarks: null,
      assignedAt: new Date(now - 2 * day - 3600000).toISOString(),
      pickedUpAt: new Date(now - 2 * day).toISOString(),
      deliveredAt: new Date(now - 2 * day + 3600000).toISOString(),
    },
  ];

  const earnings = [
    {
      id: "earn-1",
      riderId: "rp-101",
      orderId: "ord-tvg-841702",
      orderNumber: "TVG841702",
      amount: 85,
      incentive: 20,
      settlementStatus: "PAID" as const,
      createdAt: new Date(now - day).toISOString(),
    },
    {
      id: "earn-2",
      riderId: "rp-101",
      orderId: "ord-tvg-840519",
      orderNumber: "TVG840519",
      amount: 55,
      incentive: 15,
      settlementStatus: "PENDING" as const,
      createdAt: new Date(now - 2 * day).toISOString(),
    },
  ];

  g.__veggiesFallbackOps = {
    categories,
    products,
    users,
    orders,
    riders,
    assignments,
    earnings,
  };
  return g.__veggiesFallbackOps;
}

export function getFallbackStore() {
  return initStore();
}
