export interface PricingProductInput {
  b2cPrice: number;
  b2bPrice: number;
  bulkTiers?: { minQty: number; pricePerUnit: number }[];
}

export interface PricingUserInput {
  accountType?: string | null;
  businessStatus?: string | null;
}

/**
 * Computes the effective unit price on the server based on accountType,
 * business approval status, and optional bulk quantity tiers.
 */
export function calculateEffectiveUnitPrice(
  product: PricingProductInput,
  user: PricingUserInput | null | undefined,
  quantity: number = 1,
  customHotelPrice?: number | null
): {
  unitPrice: number;
  isB2BApplied: boolean;
  tierApplied: boolean;
  hotelPriceApplied: boolean;
} {
  const isApprovedB2B =
    user?.accountType === "B2B" && user?.businessStatus === "APPROVED";

  if (!isApprovedB2B) {
    return {
      unitPrice: product.b2cPrice,
      isB2BApplied: false,
      tierApplied: false,
      hotelPriceApplied: false,
    };
  }

  // Priority 1: Individual Hotel Product Price
  if (typeof customHotelPrice === "number" && Number.isFinite(customHotelPrice) && customHotelPrice > 0) {
    return {
      unitPrice: customHotelPrice,
      isB2BApplied: true,
      tierApplied: false,
      hotelPriceApplied: true,
    };
  }

  let unitPrice = product.b2bPrice;
  let tierApplied = false;

  if (product.bulkTiers && product.bulkTiers.length > 0) {
    const sorted = [...product.bulkTiers].sort((a, b) => b.minQty - a.minQty);
    const matched = sorted.find((t) => quantity >= t.minQty);
    if (matched && matched.pricePerUnit < unitPrice) {
      unitPrice = matched.pricePerUnit;
      tierApplied = true;
    }
  }

  return {
    unitPrice,
    isB2BApplied: true,
    tierApplied,
    hotelPriceApplied: false,
  };
}

/**
 * Formats unit labels cleanly without unnecessary leading "1 "
 * e.g. "1 kg" -> "KG", "1 piece" -> "PIECE", "500 g" -> "500 G"
 */
export function formatUnitLabel(unit?: string | null): string {
  const raw = String(unit || "KG").trim();
  const stripped = raw.replace(/^1\s+/i, "").trim();
  return (stripped || raw).toUpperCase();
}

export function getNextDayDateString(): string {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  return tomorrow.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount * 100) / 100}`;
}

export function generateOrderNumber(): string {
  const random = Math.floor(100000 + Math.random() * 900000);
  return `TVG${random}`;
}

export function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);
  return `INV-${year}-${random}`;
}
