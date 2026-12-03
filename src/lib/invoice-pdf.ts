import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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

// Vertical Half-A4 dimensions: 105mm wide x 297mm tall
const HALF_A4_WIDTH = 105;
const HALF_A4_HEIGHT = 297;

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

function formatInr(amount: number): string {
  return `Rs. ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Builds a Vertical Half-A4 (105mm x 297mm) Tax Invoice PDF
 * matching The_Veggies_Vertical_Half_A4.pdf layout.
 */
export function buildOrderInvoiceDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [HALF_A4_WIDTH, HALF_A4_HEIGHT],
  });

  const pageWidth = HALF_A4_WIDTH;
  const pageHeight = HALF_A4_HEIGHT;
  const margin = 7;
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const gst = order.invoice?.gstNumber || order.user?.businessProfile?.gstNumber;
  const discount = order.discount ?? order.discountAmount ?? 0;
  const tax = order.taxAmount ?? 0;
  const driverName = order.riderAssignment?.rider?.user?.name || "Unassigned";

  // Full-width Green Header matching reference
  doc.setFillColor(46, 115, 13);
  doc.rect(0, 0, pageWidth, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("THE VEGGIES", margin, 9.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text("Fresh Farm Vegetables · Wholesale & B2B Supply", margin, 14.5);
  doc.text("Miyapur Central Hub, Hyderabad", margin, 18.5);
  doc.text("+91 99999 99999", margin, 22.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("TAX INVOICE", margin, 29.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Invoice: ${invNum}`, margin, 34.5);
  doc.text(
    `Date: ${new Date(order.invoice?.issuedAt || order.invoice?.createdAt || order.createdAt).toLocaleDateString("en-IN")}`,
    pageWidth - margin,
    34.5,
    { align: "right" }
  );

  // Stacked Billed To section
  let y = 46;
  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Billed To:", margin, y);
  y += 4.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  const wrappedName = doc.splitTextToSize(fullName, pageWidth - margin * 2);
  doc.text(wrappedName, margin, y);
  y += wrappedName.length * 3.8;

  if (line1) {
    const wrappedAddr = doc.splitTextToSize(line1, pageWidth - margin * 2);
    doc.text(wrappedAddr, margin, y);
    y += wrappedAddr.length * 3.8;
  }
  doc.text(cityPin, margin, y);
  y += 3.8;
  doc.text(`Ph: ${mobile}`, margin, y);
  y += 3.8;
  if (gst) {
    doc.text(`GSTIN: ${gst}`, margin, y);
    y += 3.8;
  }

  // Stacked Order Summary section
  y += 3.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Order Summary:", margin, y);
  y += 4.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.text(`Order ID: #${order.orderNumber}`, margin, y);
  y += 3.8;
  doc.text(
    `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
    margin,
    y
  );
  y += 3.8;
  doc.text(`Delivery: ${order.deliveryDate}`, margin, y);
  y += 3.8;
  doc.text(`Payment: ${order.paymentMethod} (${order.paymentStatus})`, margin, y);
  y += 3.8;
  doc.text(`Driver: ${driverName}`, margin, y);
  y += 5;

  // Complete Product Table fitted to 105mm width (91mm table width)
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 24 },
    head: [["#", "Vegetable Name", "Qty", "Unit", "Rate", "Amount"]],
    body: order.items.map((item, idx) => {
      const lineTotal = item.lineTotal ?? item.totalPrice ?? item.quantity * item.unitPrice;
      return [
        String(idx + 1),
        item.productName,
        String(item.quantity),
        item.unit,
        formatInr(item.unitPrice),
        formatInr(lineTotal),
      ];
    }),
    headStyles: {
      fillColor: [46, 115, 13],
      textColor: [255, 255, 255],
      fontSize: 7,
      cellPadding: 1.8,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 7,
      cellPadding: 1.8,
      overflow: "linebreak",
      textColor: [27, 36, 24],
    },
    columnStyles: {
      0: { cellWidth: 6, halign: "center" },
      1: { cellWidth: 33 },
      2: { cellWidth: 9, halign: "right" },
      3: { cellWidth: 11, halign: "center" },
      4: { cellWidth: 15, halign: "right" },
      5: { cellWidth: 17, halign: "right" },
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;

  if (finalY + 55 > pageHeight) {
    doc.addPage([HALF_A4_WIDTH, HALF_A4_HEIGHT], "portrait");
    finalY = 14;
  }

  // Totals Divider & Summary
  const summaryY = finalY + 4;
  doc.setDrawColor(220, 232, 207);
  doc.line(margin, summaryY, pageWidth - margin, summaryY);

  let ty = summaryY + 5.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(40, 40, 40);
  doc.text("Subtotal:", 44, ty);
  doc.text(formatInr(order.subtotal), pageWidth - margin, ty, { align: "right" });
  ty += 5;

  if (discount > 0) {
    doc.text("Discount:", 44, ty);
    doc.text(`-${formatInr(discount)}`, pageWidth - margin, ty, { align: "right" });
    ty += 5;
  }

  doc.text("Delivery Charge:", 44, ty);
  doc.text(formatInr(order.deliveryCharge), pageWidth - margin, ty, { align: "right" });
  ty += 5;

  if (tax > 0) {
    doc.text("Tax:", 44, ty);
    doc.text(formatInr(tax), pageWidth - margin, ty, { align: "right" });
    ty += 5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(46, 115, 13);
  doc.text("Grand Total:", 44, ty + 0.5);
  doc.text(formatInr(order.totalAmount), pageWidth - margin, ty + 0.5, {
    align: "right",
  });

  // Signatures matching reference layout
  const sigY = ty + 14;
  doc.setTextColor(95, 95, 95);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text("Prepared By: ______________", margin, sigY);
  doc.text("Packed By: ______________", 56, sigY);
  doc.text(`Driver: ${driverName}`, margin, sigY + 8);
  doc.text("Customer Signature: ________________________", margin, sigY + 20);
  doc.text("Authorized Signatory: ________________________", margin, sigY + 32);

  return doc;
}

/**
 * Builds a Vertical Half-A4 (105mm x 297mm) Packing Slip PDF
 * matching the same half-A4 vertical strip format.
 */
export function buildPackingSlipDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [HALF_A4_WIDTH, HALF_A4_HEIGHT],
  });

  const pageWidth = HALF_A4_WIDTH;
  const pageHeight = HALF_A4_HEIGHT;
  const margin = 7;
  const slipNum = `PS-${order.orderNumber}`;
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const driverName = order.riderAssignment?.rider?.user?.name || "Pending Assignment";
  const totalQty = order.items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  doc.setFillColor(27, 94, 32);
  doc.rect(0, 0, pageWidth, 30, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("THE VEGGIES", margin, 10);
  doc.setFontSize(9.5);
  doc.text("PACKING SLIP", margin, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`Slip: ${slipNum}  |  Order: #${order.orderNumber}`, margin, 24);
  doc.text(`Delivery: ${order.deliveryDate}`, pageWidth - margin, 24, { align: "right" });

  let y = 37;
  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.text(`Deliver To: ${fullName}`, margin, y);
  y += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Ph: ${mobile}`, margin, y);
  y += 4;
  const wrappedAddr = doc.splitTextToSize(`${line1}, ${cityPin}`, pageWidth - margin * 2);
  doc.text(wrappedAddr, margin, y);
  y += wrappedAddr.length * 3.8 + 1;

  doc.setFont("helvetica", "bold");
  doc.text(`Driver Partner: ${driverName}`, margin, y);
  y += 4;
  doc.text(`Items: ${order.items.length}  |  Total Qty: ${totalQty}`, margin, y);
  y += 4;

  if (order.deliveryNotes) {
    doc.setFont("helvetica", "italic");
    const wrappedNote = doc.splitTextToSize(`Note: ${order.deliveryNotes}`, pageWidth - margin * 2);
    doc.text(wrappedNote, margin, y);
    y += wrappedNote.length * 3.5 + 1;
  }

  autoTable(doc, {
    startY: y + 1,
    margin: { left: margin, right: margin, bottom: 24 },
    head: [["Check", "#", "Vegetable Name", "Qty", "Unit"]],
    body: order.items.map((item, idx) => [
      "[   ]",
      String(idx + 1),
      item.productName,
      String(item.quantity),
      item.unit,
    ]),
    headStyles: {
      fillColor: [27, 94, 32],
      textColor: [255, 255, 255],
      fontSize: 7,
      cellPadding: 1.8,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 7.2,
      cellPadding: 1.8,
      textColor: [20, 20, 20],
    },
    columnStyles: {
      0: { cellWidth: 11, halign: "center", fontStyle: "bold" },
      1: { cellWidth: 7, halign: "center" },
      2: { cellWidth: 46 },
      3: { cellWidth: 13, halign: "right", fontStyle: "bold" },
      4: { cellWidth: 14, halign: "center" },
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;
  if (finalY + 28 > pageHeight) {
    doc.addPage([HALF_A4_WIDTH, HALF_A4_HEIGHT], "portrait");
    finalY = 14;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(60, 60, 60);
  doc.text(`Packing Date: ${new Date().toLocaleDateString("en-IN")}`, margin, finalY + 8);
  doc.text("Packed By: ________________________", margin, finalY + 16);
  doc.text("Verified By Driver: ________________________", margin, finalY + 24);

  return doc;
}

export function downloadOrderInvoicePdf(order: InvoiceOrderData) {
  const doc = buildOrderInvoiceDoc(order);
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  doc.save(`${invNum}-Vertical-Half-A4.pdf`);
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
  doc.save(`PackingSlip-${order.orderNumber}-Half-A4.pdf`);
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
