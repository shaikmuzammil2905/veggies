export type PurchaseUnit = "Box" | "Dozen" | "KG" | "Piece";
export type SalesUnit = "KG" | "Piece";

export function roundQty(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val * 1000) / 1000;
}

export function normalizePurchaseUnit(unit?: string | null): PurchaseUnit {
  const u = String(unit || "").trim().toLowerCase();
  if (u === "box" || u === "boxes") return "Box";
  if (u === "dozen" || u === "dozens") return "Dozen";
  if (u === "piece" || u === "pieces" || u === "pcs") return "Piece";
  return "KG";
}

export function normalizeSalesUnit(unit?: string | null, purchaseUnit?: string | null): SalesUnit {
  const u = String(unit || "").trim().toLowerCase();
  if (u === "piece" || u === "pieces" || u === "pcs") return "Piece";
  if (u === "kg" || u === "kgs") return "KG";
  const pu = normalizePurchaseUnit(purchaseUnit);
  return pu === "Dozen" || pu === "Piece" ? "Piece" : "KG";
}

export function defaultConversionForUnit(purchaseUnit: PurchaseUnit): number {
  if (purchaseUnit === "Box") return 25;
  if (purchaseUnit === "Dozen") return 12;
  return 1;
}

export function computeConvertedQty(
  qty: number,
  purchaseUnit: string,
  conversionQty: number
): number {
  const pu = normalizePurchaseUnit(purchaseUnit);
  const conv = Number(conversionQty) > 0 ? Number(conversionQty) : defaultConversionForUnit(pu);
  if (pu === "Box" || pu === "Dozen") {
    return roundQty(qty * conv);
  }
  return roundQty(qty);
}

export interface FormattedStockBreakdown {
  fullUnits: number;
  remainder: number;
  decimalUnits: number;
  displayText: string;
  compactText: string;
}

export function formatRemainingStock(
  stockBase: number,
  purchaseUnit: string,
  salesUnit: string,
  conversionQty: number
): FormattedStockBreakdown {
  const safeStock = Math.max(0, roundQty(stockBase));
  const pu = normalizePurchaseUnit(purchaseUnit);
  const su = normalizeSalesUnit(salesUnit, pu);
  const conv = Number(conversionQty) > 0 ? Number(conversionQty) : defaultConversionForUnit(pu);

  if (pu === "Box" && conv > 0) {
    const fullUnits = Math.floor(safeStock / conv + 1e-9);
    const remainder = roundQty(safeStock - fullUnits * conv);
    const decimalUnits = roundQty(safeStock / conv);
    const boxWord = fullUnits === 1 ? "Box" : "Boxes";
    return {
      fullUnits,
      remainder,
      decimalUnits,
      displayText: `${fullUnits} Full ${boxWord} + ${remainder} ${su} Remaining`,
      compactText: `${fullUnits} ${boxWord} + ${remainder} ${su}`,
    };
  }

  if (pu === "Dozen" && conv > 0) {
    const fullUnits = Math.floor(safeStock / conv + 1e-9);
    const remainder = roundQty(safeStock - fullUnits * conv);
    const decimalUnits = roundQty(safeStock / conv);
    const pieceWord = remainder === 1 ? "Piece" : "Pieces";
    return {
      fullUnits,
      remainder,
      decimalUnits,
      displayText: `${fullUnits} Dozen + ${remainder} ${pieceWord}`,
      compactText: `${fullUnits} Dozen + ${remainder} ${pieceWord}`,
    };
  }

  const unitLabel = su === "Piece" ? (safeStock === 1 ? "Piece" : "Pieces") : "KG";
  return {
    fullUnits: safeStock,
    remainder: 0,
    decimalUnits: safeStock,
    displayText: `${safeStock} ${unitLabel}`,
    compactText: `${safeStock} ${unitLabel}`,
  };
}

export function generateLedgerCode(type: "PURCHASE" | "SALE" | "ADJUSTMENT"): string {
  const prefix = type === "PURCHASE" ? "TXN-P" : type === "SALE" ? "TXN-S" : "TXN-A";
  const rand = Math.floor(100000 + Math.random() * 900000);
  const ts = Date.now().toString().slice(-4);
  return `${prefix}-${ts}${rand}`;
}
