import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatUnitLabel } from "./pricing";

export interface InvoiceOrderData {
  orderNumber: string;
  createdAt: string;
  buyerAccountType: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discount?: number;
  discountAmount?: number;
  deliveryCharge: number;
  taxAmount?: number;
  totalAmount: number;
  total?: number;
  deliveryDate: string;
  deliverySlotLabel?: string;
  deliverySlot?: string;
  deliveryNotes?: string | null;
  addressSnapshot?: string;
  deliveryAddressSnapshot?: string;
  invoice?: {
    invoiceNumber: string;
    gstNumber?: string | null;
    issuedAt?: string;
    createdAt?: string;
  } | null;
  riderAssignment?: {
    status: string;
    rider?: {
      riderCode?: string;
      user?: { name: string; mobile?: string };
    } | null;
  } | null;
  user?: {
    name: string;
    mobile: string;
    email?: string | null;
    businessProfile?: {
      businessName: string;
      gstNumber?: string | null;
    } | null;
  };
  items: {
    productName: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    lineTotal?: number;
    totalPrice?: number;
  }[];
}

// Vertical Half-A4 physical dimensions: 105mm wide x 297mm tall
const HALF_A4_WIDTH = 105;
const HALF_A4_HEIGHT = 297;

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function formatInr(amount: unknown): string {
  const n = safeNum(amount, 0);
  return `Rs. ${n.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function parseAddress(order: InvoiceOrderData): {
  fullName: string;
  line1: string;
  cityPin: string;
  mobile: string;
} {
  let addr: Record<string, string> = {};
  try {
    addr = JSON.parse(order.addressSnapshot || order.deliveryAddressSnapshot || "{}");
  } catch {
    addr = {};
  }
  const fullName =
    order.user?.businessProfile?.businessName ||
    addr.fullName ||
    order.user?.name ||
    "Customer";
  const line1 = [
    addr.houseNo,
    addr.street,
    addr.addressLine1,
    addr.addressLine2,
    addr.area,
  ]
    .filter(Boolean)
    .join(", ");
  const cityPin = [addr.city || "Hyderabad", addr.pincode].filter(Boolean).join(" - ");
  const mobile = addr.mobile || order.user?.mobile || "";
  return { fullName, line1, cityPin, mobile };
}

function drawGreenLeafMark(doc: jsPDF, cx: number, cy: number) {
  doc.setFillColor(124, 214, 58);
  doc.ellipse(cx - 2.1, cy + 0.4, 2.2, 4.1, "F");
  doc.setFillColor(156, 232, 74);
  doc.ellipse(cx + 2.1, cy - 0.6, 2.0, 3.8, "F");
  doc.setDrawColor(16, 102, 26);
  doc.setLineWidth(0.35);
  doc.line(cx - 2.1, cy - 2.4, cx - 0.8, cy + 3.6);
  doc.line(cx + 2.1, cy - 3.2, cx + 0.6, cy + 3.6);
}

function drawHalfA4Footer(doc: jsPDF, pageWidth: number, pageHeight: number) {
  // Thank you banner
  const thankY = pageHeight - 40;
  doc.setDrawColor(98, 178, 58);
  doc.setLineWidth(0.4);
  doc.line(6, thankY + 3.2, 24, thankY + 3.2);
  doc.line(pageWidth - 24, thankY + 3.2, pageWidth - 6, thankY + 3.2);

  doc.setTextColor(18, 92, 26);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text("Thank you for choosing THE VEGGIES!", pageWidth / 2, thankY + 4.3, {
    align: "center",
  });

  // Decorative green wave & produce band at bottom
  doc.setFillColor(232, 246, 224);
  doc.rect(0, pageHeight - 31, pageWidth, 14, "F");

  // Stylized fresh produce vector accents on the light band
  doc.setFillColor(224, 56, 40); // tomatoes
  doc.circle(12, pageHeight - 19, 4.2, "F");
  doc.circle(18.5, pageHeight - 17.5, 3.8, "F");
  doc.setFillColor(242, 134, 34); // carrots
  doc.ellipse(35, pageHeight - 18.5, 9, 2.5, "F");
  doc.setFillColor(138, 28, 92); // red onions
  doc.circle(55, pageHeight - 17.5, 4.0, "F");
  doc.circle(61.5, pageHeight - 18.5, 3.5, "F");
  doc.setFillColor(56, 152, 42); // capsicum & greens
  doc.circle(76, pageHeight - 19, 4.2, "F");
  doc.setFillColor(224, 188, 118); // potatoes
  doc.ellipse(91, pageHeight - 18, 5.2, 3.5, "F");

  // Lime wave + deep green bottom curve
  doc.setFillColor(104, 198, 48);
  doc.rect(0, pageHeight - 16, pageWidth, 3.2, "F");
  doc.setFillColor(16, 102, 26);
  doc.rect(0, pageHeight - 12.8, pageWidth, 12.8, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text("Fresh  ·  Healthy  ·  Natural", pageWidth / 2, pageHeight - 5.2, {
    align: "center",
  });
}

/**
 * Builds a Vertical Half-A4 (105mm x 297mm) Tax Invoice PDF
 * visually matching the reference image, with zero Rs. undefined values.
 */
export function buildOrderInvoiceDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [HALF_A4_WIDTH, HALF_A4_HEIGHT],
  });

  const pageWidth = HALF_A4_WIDTH; // 105mm
  const pageHeight = HALF_A4_HEIGHT; // 297mm
  const margin = 5.5;
  const ordNum = order.orderNumber || "ORD";
  const invNum = order.invoice?.invoiceNumber || `INV-${ordNum}`;
  const rawDate = order.invoice?.issuedAt || order.invoice?.createdAt || order.createdAt || new Date();
  const invDate = new Date(rawDate).toLocaleDateString("en-IN");
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const gst = order.invoice?.gstNumber || order.user?.businessProfile?.gstNumber;
  const driverName = order.riderAssignment?.rider?.user?.name || "Assigned Soon";

  // Safe item calculations (never Rs. undefined or NaN)
  const normalizedItems = (order.items || []).map((item) => {
    const qty = safeNum(item.quantity, 0);
    const totalFromRow = safeNum(item.lineTotal ?? item.totalPrice, NaN);
    const rate =
      safeNum(item.unitPrice, NaN) ||
      (Number.isFinite(totalFromRow) && qty > 0 ? totalFromRow / qty : 0);
    const amount = Number.isFinite(totalFromRow) ? totalFromRow : qty * rate;
    return {
      name: String(item.productName || "Vegetable"),
      qty,
      unit: formatUnitLabel(item.unit || "kg"),
      rate,
      amount,
    };
  });

  const itemsSubtotal = normalizedItems.reduce((s, i) => s + i.amount, 0);
  const subtotal = safeNum(order.subtotal, itemsSubtotal) || itemsSubtotal;
  const discount = safeNum(order.discount ?? order.discountAmount, 0);
  const deliveryCharge = safeNum(order.deliveryCharge, 0);
  const tax = safeNum(order.taxAmount, 0);
  const grandTotal =
    safeNum(order.totalAmount ?? order.total, NaN) ||
    Math.max(0, subtotal - discount + deliveryCharge + tax);

  // Top Green Header + Lime Accent Strip
  doc.setFillColor(108, 198, 48);
  doc.rect(0, 0, pageWidth, 27, "F");
  doc.setFillColor(16, 102, 26);
  doc.rect(0, 0, pageWidth, 24.5, "F");

  drawGreenLeafMark(doc, 11.5, 12.2);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("THE VEGGIES", 19, 10.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.6);
  doc.text("Fresh Farm Vegetables - Wholesale & B2B Supply", 19, 14.8);
  doc.text("Miyapur Central Hub, Hyderabad · +91 99999 99999", 19, 18.8);

  // Vertical divider
  doc.setDrawColor(145, 215, 110);
  doc.setLineWidth(0.3);
  doc.line(68, 4.5, 68, 20.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("TAX INVOICE", 71, 9.8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.8);
  doc.text(`Invoice No: ${invNum}`, 71, 14.5);
  doc.text(`Date: ${invDate}`, 71, 18.8);

  // Bill To (Left) & Delivery/Payment/Driver (Right)
  const metaTop = 32;
  doc.setTextColor(16, 102, 26);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Bill To:", margin, metaTop);

  doc.setTextColor(20, 28, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.8);
  const wrappedName = doc.splitTextToSize(fullName, 49);
  doc.text(wrappedName, margin, metaTop + 4.8);
  let leftY = metaTop + 4.8 + wrappedName.length * 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  if (line1) {
    const wrappedAddr = doc.splitTextToSize(line1, 49);
    doc.text(wrappedAddr, margin, leftY);
    leftY += wrappedAddr.length * 3.4;
  }
  doc.text(cityPin, margin, leftY);
  leftY += 3.5;
  if (mobile) {
    doc.text(`Ph: ${mobile}`, margin, leftY);
    leftY += 3.5;
  }
  if (gst) {
    doc.text(`GSTIN: ${gst}`, margin, leftY);
    leftY += 3.5;
  }

  // Vertical green divider between Bill To and Delivery info
  doc.setDrawColor(108, 198, 48);
  doc.setLineWidth(0.35);
  doc.line(57, metaTop - 1, 57, Math.max(leftY, metaTop + 17));

  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  const rxL = 59.5;
  const rxV = 73.5;
  doc.text("Delivery", rxL, metaTop + 2);
  doc.text(`: ${order.deliveryDate || invDate}`, rxV, metaTop + 2);
  doc.text("Payment", rxL, metaTop + 7.5);
  doc.text(
    `: ${order.paymentMethod || "UPI"} (${order.paymentStatus || "PAID"})`,
    rxV,
    metaTop + 7.5
  );
  doc.text("Driver", rxL, metaTop + 13);
  doc.text(`: ${driverName}`, rxV, metaTop + 13);

  const tableStartY = Math.max(leftY + 4, metaTop + 21);

  // 5-Column Vegetable Table fitted cleanly to 94mm (105mm - 2*5.5mm)
  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: margin, bottom: 45 },
    head: [["#", "Vegetable Name", "Quantity", "Rate", "Amount"]],
    body: normalizedItems.map((item, idx) => [
      String(idx + 1),
      item.name,
      `${item.qty} ${item.unit}`,
      formatInr(item.rate),
      formatInr(item.amount),
    ]),
    headStyles: {
      fillColor: [16, 102, 26],
      textColor: [255, 255, 255],
      fontSize: 7.2,
      fontStyle: "bold",
      cellPadding: 2,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 7.2,
      cellPadding: 2,
      lineColor: [214, 232, 204],
      lineWidth: 0.2,
      overflow: "linebreak",
      textColor: [27, 36, 24],
    },
    columnStyles: {
      0: { cellWidth: 7, halign: "center" },
      1: { cellWidth: 38 },
      2: { cellWidth: 16, halign: "center", fontStyle: "bold" },
      3: { cellWidth: 16, halign: "right" },
      4: { cellWidth: 17, halign: "right", fontStyle: "bold" },
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;

  if (finalY + 72 > pageHeight) {
    doc.addPage([HALF_A4_WIDTH, HALF_A4_HEIGHT], "portrait");
    finalY = 14;
  }

  // Totals Section (Subtotal, Tax/Delivery, prominent Green Grand Total Pill)
  let ty = finalY + 7;
  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);

  doc.text("Subtotal:", 72, ty, { align: "right" });
  doc.text(formatInr(subtotal), pageWidth - margin - 2, ty, { align: "right" });
  ty += 5;

  if (discount > 0) {
    doc.text("Discount:", 72, ty, { align: "right" });
    doc.text(`-${formatInr(discount)}`, pageWidth - margin - 2, ty, { align: "right" });
    ty += 5;
  }

  if (tax > 0) {
    doc.text("GST / Tax:", 72, ty, { align: "right" });
    doc.text(formatInr(tax), pageWidth - margin - 2, ty, { align: "right" });
    ty += 5;
  }

  if (deliveryCharge > 0) {
    doc.text("Delivery Charge:", 72, ty, { align: "right" });
    doc.text(formatInr(deliveryCharge), pageWidth - margin - 2, ty, { align: "right" });
    ty += 5;
  }

  // Prominent Green Rounded Grand Total Pill
  const pillY = ty + 1.5;
  doc.setFillColor(16, 102, 26);
  doc.roundedRect(44, pillY, pageWidth - margin - 44, 9.5, 2.5, 2.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Grand Total:", 72, pillY + 6.4, { align: "right" });
  doc.text(formatInr(grandTotal), pageWidth - margin - 2.5, pillY + 6.4, {
    align: "right",
  });

  drawHalfA4Footer(doc, pageWidth, pageHeight);

  return doc;
}

/**
 * Builds a Vertical Half-A4 (105mm x 297mm) Packing Slip PDF
 * with Qty+Unit combined side-by-side (e.g. 3kg) and checkboxes.
 */
export function buildPackingSlipDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [HALF_A4_WIDTH, HALF_A4_HEIGHT],
  });

  const pageWidth = HALF_A4_WIDTH;
  const pageHeight = HALF_A4_HEIGHT;
  const margin = 5.5;
  const ordNum = order.orderNumber || "ORD";
  const slipNum = `PS-${ordNum}`;
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const driverName = order.riderAssignment?.rider?.user?.name || "Pending Assignment";
  const totalQty = (order.items || []).reduce((s, i) => s + safeNum(i.quantity, 0), 0);

  doc.setFillColor(108, 198, 48);
  doc.rect(0, 0, pageWidth, 25, "F");
  doc.setFillColor(16, 102, 26);
  doc.rect(0, 0, pageWidth, 22.5, "F");

  drawGreenLeafMark(doc, 11.5, 11.2);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("THE VEGGIES · PACKING SLIP", 19, 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.text(`Slip: ${slipNum}  |  Order: #${ordNum}`, 19, 15.5);
  doc.text(`Delivery: ${order.deliveryDate || "-"}`, pageWidth - margin, 15.5, {
    align: "right",
  });

  let y = 30;
  doc.setFillColor(234, 246, 228);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 19, 2, 2, "F");
  doc.setTextColor(20, 28, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text(`Deliver To: ${fullName} (Ph: ${mobile})`, margin + 2.5, y + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  const wrappedAddr = doc.splitTextToSize(`${line1}, ${cityPin}`, pageWidth - margin * 2 - 5);
  doc.text(wrappedAddr.slice(0, 2), margin + 2.5, y + 9.5);
  doc.setFont("helvetica", "bold");
  doc.text(`Driver: ${driverName}`, margin + 2.5, y + 16.5);
  doc.text(
    `Items: ${(order.items || []).length}  |  Qty: ${totalQty}`,
    pageWidth - margin - 2.5,
    y + 16.5,
    { align: "right" }
  );

  y += 22;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 42 },
    head: [["Check", "#", "Vegetable Name", "Qty"]],
    body: (order.items || []).map((item, idx) => [
      "[   ]",
      String(idx + 1),
      String(item.productName || "Vegetable"),
      `${safeNum(item.quantity, 0)} ${formatUnitLabel(item.unit || "kg")}`,
    ]),
    headStyles: {
      fillColor: [16, 102, 26],
      textColor: [255, 255, 255],
      fontSize: 7.2,
      cellPadding: 2,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 7.2,
      cellPadding: 2,
      lineColor: [214, 232, 204],
      lineWidth: 0.2,
      textColor: [20, 20, 20],
    },
    columnStyles: {
      0: { cellWidth: 12, halign: "center", fontStyle: "bold" },
      1: { cellWidth: 8, halign: "center" },
      2: { cellWidth: 56 },
      3: { cellWidth: 18, halign: "right", fontStyle: "bold" },
    },
  });

  drawHalfA4Footer(doc, pageWidth, pageHeight);
  return doc;
}

export function downloadOrderInvoicePdf(order: InvoiceOrderData) {
  const doc = buildOrderInvoiceDoc(order);
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber || "ORDER"}`;
  doc.save(`${invNum}-Half-A4.pdf`);
}

export function getOrderInvoiceBlobUrl(order: InvoiceOrderData): string {
  const doc = buildOrderInvoiceDoc(order);
  return URL.createObjectURL(doc.output("blob"));
}

export function printOrderInvoicePdf(order: InvoiceOrderData) {
  const doc = buildOrderInvoiceDoc(order);
  doc.autoPrint();
  const url = URL.createObjectURL(doc.output("blob"));
  window.open(url, "_blank");
}

export function downloadPackingSlipPdf(order: InvoiceOrderData) {
  const doc = buildPackingSlipDoc(order);
  doc.save(`PackingSlip-${order.orderNumber || "ORDER"}-Half-A4.pdf`);
}

export function getPackingSlipBlobUrl(order: InvoiceOrderData): string {
  const doc = buildPackingSlipDoc(order);
  return URL.createObjectURL(doc.output("blob"));
}

export function printPackingSlipPdf(order: InvoiceOrderData) {
  const doc = buildPackingSlipDoc(order);
  doc.autoPrint();
  const url = URL.createObjectURL(doc.output("blob"));
  window.open(url, "_blank");
}
