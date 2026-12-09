export interface Address {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  houseNo: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  instructions?: string | null;
  isDefault: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  email?: string | null;
  mobile: string;
  accountType: "B2C" | "B2B";
  role: "CUSTOMER" | "ADMIN" | "RIDER";
  businessStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  businessProfile?: {
    businessName: string;
    businessType: string;
    contactPerson: string;
    gstNumber?: string | null;
    businessAddress: string;
    allowPayLater: boolean;
  } | null;
  addresses: Address[];
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl: string;
  _count?: { products: number };
}

export interface BulkTier {
  id?: string;
  minQty: number;
  pricePerUnit: number;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  effectivePrice: number;
  stock: number;
  isAvailable: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isFreshArrival?: boolean;
  isTodaySpecial?: boolean;
  badges?: string;
  primaryImage: string;
  images?: { id: string; url: string }[];
  category?: { id: string; name: string; slug: string };
  bulkTiers?: BulkTier[];
}

export interface CartItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  unit: string;
  stock: number;
  isAvailable: boolean;
  image: string;
  quantity: number;
  unitPrice: number;
  retailPrice: number;
  isB2BApplied: boolean;
  tierApplied: boolean;
  lineTotal: number;
}

export interface CartSummary {
  itemCount: number;
  totalUnits: number;
  itemTotal: number;
  discount: number;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  taxAmount: number;
  totalPayable: number;
}

export interface DeliverySlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  deliveryCharge: number;
  freeDeliveryAbove: number;
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderStatusHistoryRecord {
  id: string;
  status: string;
  note?: string | null;
  updatedBy?: string | null;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  buyerAccountType: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  taxAmount: number;
  totalAmount: number;
  addressSnapshot: string;
  deliveryDate: string;
  deliverySlotLabel: string;
  expectedDeliveryTime?: string | null;
  deliveryNotes?: string | null;
  createdAt: string;
  items: OrderItemRecord[];
  statusHistory?: OrderStatusHistoryRecord[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}
