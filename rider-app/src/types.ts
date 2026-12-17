export interface RiderProfile {
  id: string;
  userId: string;
  riderCode: string;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  isOnline: boolean;
  vehicleType: string;
  vehicleNumber: string;
  vehicleModel?: string | null;
  licenseNumber?: string | null;
  bankAccountName?: string | null;
  bankAccountNo?: string | null;
  ifscCode?: string | null;
  upiId?: string | null;
  currentLat?: number | null;
  currentLng?: number | null;
  name?: string;
  mobile?: string;
  email?: string | null;
}

export interface RiderUser {
  id: string;
  name: string;
  email?: string | null;
  mobile: string;
  role: "RIDER" | "CUSTOMER" | "ADMIN" | "STAFF";
  riderProfile?: RiderProfile | null;
}

export interface RiderOrderItem {
  id: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface RiderAssignment {
  id: string;
  orderId: string;
  riderId: string;
  status: string;
  pickupLocation: string;
  deliveryOtp?: string | null;
  assignedAt: string;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    totalAmount: number;
    total?: number;
    addressSnapshot: string;
    deliveryDate: string;
    deliverySlotLabel: string;
    deliveryNotes?: string | null;
    items: RiderOrderItem[];
    user?: {
      name: string;
      mobile: string;
      accountType?: string;
    };
  };
}

export interface RiderStats {
  todaysOrders: number;
  completed: number;
  onTheWay: number;
  cancelled: number;
  todaysEarnings: number;
}

export interface EarningsSummary {
  today: number;
  weekly: number;
  monthly: number;
  lifetime: number;
  pendingSettlement: number;
  paidSettlement: number;
  completedDeliveries: number;
}

export interface EarningRecord {
  id: string;
  baseFee: number;
  incentive: number;
  totalEarning: number;
  payoutStatus: string;
  createdAt: string;
  order: {
    orderNumber: string;
    total: number;
  };
}
