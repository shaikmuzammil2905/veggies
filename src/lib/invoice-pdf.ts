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

function drawA5Frame(doc: jsPDF) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  doc.setDrawColor(196, 224, 180);
  doc.setLineWidth(0.4);
  doc.rect(4, 4, w - 8, h - 8, "S");
}

/**
 * Builds an A5 Portrait (148mm x 210mm) half-page vertical Tax Invoice PDF
 * with a grand, framed, print-ready layout.
 */
export function buildOrderInvoiceDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a5",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 148mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const margin = 8;
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const gst = order.invoice?.gstNumber || order.user?.businessProfile?.gstNumber;
  const discount = order.discount ?? order.discountAmount ?? 0;
  const tax = order.taxAmount ?? 0;
  const driverName = order.riderAssignment?.rider?.user?.name || "Unassigned";

  drawA5Frame(doc);

  // Grand Dual-Tone Header
  doc.setFillColor(29, 94, 21);
  doc.rect(4, 4, pageWidth - 8, 22, "F");
  doc.setFillColor(231, 138, 45);
  doc.rect(4, 26, pageWidth - 8, 1.3, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("THE VEGGIES", margin, 11.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text("Fresh Farm Vegetables · B2B Wholesale & Daily Supply", margin, 16.5);
  doc.text("Miyapur Central Hub, Hyderabad · +91 99999 99999", margin, 21);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("TAX INVOICE", pageWidth - margin, 11.5, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`Invoice: ${invNum}`, pageWidth - margin, 16.5, { align: "right" });
  doc.text(
    `Date: ${new Date(order.invoice?.issuedAt || order.invoice?.createdAt || order.createdAt).toLocaleDateString("en-IN")}`,
    pageWidth - margin,
    21,
    { align: "right" }
  );

  // Rounded Metadata Cards
  doc.setFillColor(246, 251, 244);
  doc.setDrawColor(214, 232, 204);
  doc.roundedRect(margin, 30, 66, 25, 2, 2, "FD");
  doc.roundedRect(76, 30, 64, 25, 2, 2, "FD");

  doc.setTextColor(29, 94, 21);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("BILLED TO", margin + 2.5, 34.5);
  doc.text("ORDER DETAILS", 78.5, 34.5);

  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const wrappedName = doc.splitTextToSize(fullName, 61);
  doc.text(wrappedName, margin + 2.5, 38.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  let leftY = 38.5 + wrappedName.length * 3.3;
  if (line1) {
    const wrappedAddr = doc.splitTextToSize(line1, 61);
    doc.text(wrappedAddr.slice(0, 2), margin + 2.5, leftY);
    leftY += Math.min(wrappedAddr.length, 2) * 3.2;
  }
  doc.text(`${cityPin} · Ph: ${mobile}`, margin + 2.5, Math.min(leftY, 51));
  if (gst) {
    doc.text(`GSTIN: ${gst}`, margin + 2.5, 53.8);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`Order ID: #${order.orderNumber}`, 78.5, 38.5);
  doc.text(
    `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
    78.5,
    42.3
  );
  doc.text(`Delivery: ${order.deliveryDate}`, 78.5, 46.1);
  doc.text(`Pay: ${order.paymentMethod} (${order.paymentStatus})`, 78.5, 49.9);
  doc.text(`Driver: ${driverName}`, 78.5, 53.7);

  // Complete Product Table
  autoTable(doc, {
    startY: 58,
    margin: { left: margin, right: margin, bottom: 26 },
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
      fillColor: [29, 94, 21],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      cellPadding: 1.8,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 7.3,
      cellPadding: 1.6,
      overflow: "linebreak",
      textColor: [27, 36, 24],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 52 },
      2: { cellWidth: 13, halign: "right" },
      3: { cellWidth: 15, halign: "center" },
      4: { cellWidth: 21, halign: "right" },
      5: { cellWidth: 23, halign: "right", fontStyle: "bold" },
    },
    didDrawPage: () => {
      drawA5Frame(doc);
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;

  if (finalY + 46 > pageHeight) {
    doc.addPage("a5", "portrait");
    drawA5Frame(doc);
    finalY = 12;
  }

  // Grand Totals Highlight Box
  const summaryY = finalY + 4;
  doc.setFillColor(239, 248, 229);
  doc.setDrawColor(175, 214, 149);
  doc.roundedRect(76, summaryY, 64, 22, 2, 2, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(40, 40, 40);
  let ty = summaryY + 4.5;
  doc.text("Subtotal:", 79, ty);
  doc.text(formatInr(order.subtotal), pageWidth - margin - 2, ty, { align: "right" });
  ty += 4;

  if (discount > 0) {
    doc.text("Discount:", 79, ty);
    doc.text(`-${formatInr(discount)}`, pageWidth - margin - 2, ty, { align: "right" });
    ty += 4;
  }

  doc.text("Delivery:", 79, ty);
  doc.text(formatInr(order.deliveryCharge), pageWidth - margin - 2, ty, { align: "right" });
  ty += 4;

  if (tax > 0) {
    doc.text("Tax:", 79, ty);
    doc.text(formatInr(tax), pageWidth - margin - 2, ty, { align: "right" });
    ty += 4;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(29, 94, 21);
  doc.text("Grand Total:", 79, summaryY + 19.5);
  doc.text(formatInr(order.totalAmount), pageWidth - margin - 2, summaryY + 19.5, {
    align: "right",
  });

  // Signatures
  const sigY = summaryY + 29;
  doc.setTextColor(90, 90, 90);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.text("Prepared By: ____________", margin, sigY);
  doc.text("Packed By: ____________", 54, sigY);
  doc.text(`Driver: ${driverName}`, 100, sigY);

  doc.text("Customer Signature: _______________", margin, sigY + 8);
  doc.text("Authorized Signatory: _______________", 82, sigY + 8);

  return doc;
}

/**
 * Builds a separate A5 Portrait Packing Slip PDF for warehouse/packing staff.
 */
export function buildPackingSlipDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a5",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 8;
  const slipNum = `PS-${order.orderNumber}`;
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const driverName = order.riderAssignment?.rider?.user?.name || "Pending Assignment";
  const totalQty = order.items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  drawA5Frame(doc);

  doc.setFillColor(27, 94, 32);
  doc.rect(4, 4, pageWidth - 8, 20, "F");
  doc.setFillColor(231, 138, 45);
  doc.rect(4, 24, pageWidth - 8, 1.2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("THE VEGGIES · PACKING SLIP", margin, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Slip #: ${slipNum}  |  Order ID: #${order.orderNumber}`, margin, 18.5);
  doc.text(`Delivery: ${order.deliveryDate}`, pageWidth - margin, 18.5, { align: "right" });

  doc.setFillColor(246, 251, 244);
  doc.setDrawColor(214, 232, 204);
  doc.roundedRect(margin, 28, pageWidth - margin * 2, 20, 2, 2, "FD");

  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(`Deliver To: ${fullName} (Ph: ${mobile})`, margin + 2.5, 33);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  const wrappedAddr = doc.splitTextToSize(`${line1}, ${cityPin}`, pageWidth - margin * 2 - 5);
  doc.text(wrappedAddr.slice(0, 2), margin + 2.5, 37);
  doc.setFont("helvetica", "bold");
  doc.text(`Driver Partner: ${driverName}`, margin + 2.5, 45);
  doc.text(
    `Items: ${order.items.length}  |  Total Qty: ${totalQty}`,
    pageWidth - margin - 2.5,
    45,
    { align: "right" }
  );

  let startY = 51;
  if (order.deliveryNotes) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.2);
    doc.text(`Note: ${order.deliveryNotes}`, margin, startY);
    startY += 4;
  }

  autoTable(doc, {
    startY,
    margin: { left: margin, right: margin, bottom: 22 },
    head: [["Check", "#", "Vegetable Name", "Required Qty", "Unit"]],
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
      fontSize: 7.5,
      cellPadding: 1.8,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 8,
      cellPadding: 1.8,
      textColor: [20, 20, 20],
    },
    columnStyles: {
      0: { cellWidth: 14, halign: "center", fontStyle: "bold" },
      1: { cellWidth: 10, halign: "center" },
      2: { cellWidth: 68 },
      3: { cellWidth: 22, halign: "right", fontStyle: "bold" },
      4: { cellWidth: 18, halign: "center" },
    },
    didDrawPage: () => {
      drawA5Frame(doc);
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;
  if (finalY + 20 > pageHeight) {
    doc.addPage("a5", "portrait");
    drawA5Frame(doc);
    finalY = 14;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(60, 60, 60);
  doc.text(`Packing Date: ${new Date().toLocaleDateString("en-IN")}`, margin, finalY + 8);
  doc.text("Packed By: ___________________", 78, finalY + 8);
  doc.text("Verified By Driver: ___________________", margin, finalY + 15);

  return doc;
}

export function downloadOrderInvoicePdf(order: InvoiceOrderData) {
  const doc = buildOrderInvoiceDoc(order);
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  doc.save(`${invNum}-A5.pdf`);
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
  doc.save(`PackingSlip-${order.orderNumber}.pdf`);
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
