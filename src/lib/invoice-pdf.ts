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

/**
 * Builds an A5 Portrait (148mm x 210mm) half-page vertical Tax Invoice PDF.
 * Automatically paginates across multiple A5 portrait pages if order has 15+ items.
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

  // Top Brand Band
  doc.setFillColor(46, 115, 13);
  doc.rect(0, 0, pageWidth, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("THE VEGGIES", margin, 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Fresh Farm Vegetables · Wholesale & B2B Supply", margin, 14);
  doc.text("Miyapur Central Hub, Hyderabad · +91 99999 99999", margin, 18.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TAX INVOICE", pageWidth - margin, 9, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Invoice: ${invNum}`, pageWidth - margin, 14, { align: "right" });
  doc.text(
    `Date: ${new Date(order.invoice?.issuedAt || order.invoice?.createdAt || order.createdAt).toLocaleDateString("en-IN")}`,
    pageWidth - margin,
    18.5,
    { align: "right" }
  );

  // Customer & Order Meta (2 columns fitting A5 cleanly)
  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Billed To:", margin, 29);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  const wrappedName = doc.splitTextToSize(fullName, 68);
  doc.text(wrappedName, margin, 33.5);
  let leftY = 33.5 + wrappedName.length * 3.5;
  if (line1) {
    const wrappedAddr = doc.splitTextToSize(line1, 68);
    doc.text(wrappedAddr, margin, leftY);
    leftY += wrappedAddr.length * 3.5;
  }
  doc.text(cityPin, margin, leftY);
  leftY += 3.5;
  doc.text(`Ph: ${mobile}`, margin, leftY);
  if (gst) {
    leftY += 3.5;
    doc.text(`GSTIN: ${gst}`, margin, leftY);
  }

  const rightX = 84;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Order Summary:", rightX, 29);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Order ID: #${order.orderNumber}`, rightX, 33.5);
  doc.text(
    `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
    rightX,
    37.5
  );
  doc.text(`Delivery: ${order.deliveryDate}`, rightX, 41.5);
  doc.text(`Payment: ${order.paymentMethod} (${order.paymentStatus})`, rightX, 45.5);
  doc.text(`Driver: ${driverName}`, rightX, 49.5);

  const tableStartY = Math.max(leftY + 5, 55);

  // Complete Product Table (never truncated, auto-paginates on A5)
  autoTable(doc, {
    startY: tableStartY,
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
      fillColor: [46, 115, 13],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      cellPadding: 1.8,
    },
    styles: {
      fontSize: 7.5,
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
      5: { cellWidth: 23, halign: "right" },
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;

  // Ensure enough room for totals + signatures on A5 page
  if (finalY + 46 > pageHeight) {
    doc.addPage("a5", "portrait");
    finalY = 12;
  }

  // Totals block
  const summaryY = finalY + 5;
  doc.setDrawColor(210, 226, 198);
  doc.line(margin, summaryY - 2, pageWidth - margin, summaryY - 2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  let ty = summaryY + 2;
  doc.text("Subtotal:", 95, ty);
  doc.text(formatInr(order.subtotal), pageWidth - margin, ty, { align: "right" });
  ty += 4.2;

  if (discount > 0) {
    doc.text("Discount:", 95, ty);
    doc.text(`-${formatInr(discount)}`, pageWidth - margin, ty, { align: "right" });
    ty += 4.2;
  }

  doc.text("Delivery Charge:", 95, ty);
  doc.text(formatInr(order.deliveryCharge), pageWidth - margin, ty, { align: "right" });
  ty += 4.2;

  if (tax > 0) {
    doc.text("Tax:", 95, ty);
    doc.text(formatInr(tax), pageWidth - margin, ty, { align: "right" });
    ty += 4.2;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(40, 99, 14);
  doc.text("Grand Total:", 95, ty + 1.5);
  doc.text(formatInr(order.totalAmount), pageWidth - margin, ty + 1.5, { align: "right" });

  // Signatures & Packing Sign-off
  const sigY = ty + 12;
  doc.setTextColor(90, 90, 90);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.text("Prepared By: ____________", margin, sigY);
  doc.text("Packed By: ____________", 54, sigY);
  doc.text(`Driver: ${driverName}`, 100, sigY);

  doc.text("Customer Signature: _______________", margin, sigY + 9);
  doc.text("Authorized Signatory: _______________", 82, sigY + 9);

  return doc;
}

/**
 * Builds a separate A5 Portrait Packing Slip PDF for warehouse/packing staff.
 * Omits financial totals and includes item verification checkboxes.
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

  doc.setFillColor(27, 94, 32);
  doc.rect(0, 0, pageWidth, 20, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("THE VEGGIES · PACKING SLIP", margin, 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Slip #: ${slipNum}  |  Order ID: #${order.orderNumber}`, margin, 15.5);
  doc.text(`Delivery: ${order.deliveryDate}`, pageWidth - margin, 15.5, { align: "right" });

  // Customer & Dispatch info
  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Deliver To:", margin, 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`${fullName} (Ph: ${mobile})`, margin, 30.5);
  const wrappedAddr = doc.splitTextToSize(`${line1}, ${cityPin}`, pageWidth - margin * 2);
  doc.text(wrappedAddr, margin, 34.5);
  let y = 34.5 + wrappedAddr.length * 3.5 + 1.5;

  doc.setFont("helvetica", "bold");
  doc.text(`Driver Partner: ${driverName}`, margin, y);
  doc.text(
    `Items: ${order.items.length}  |  Total Qty: ${totalQty}`,
    pageWidth - margin,
    y,
    { align: "right" }
  );
  y += 4;

  if (order.deliveryNotes) {
    doc.setFont("helvetica", "italic");
    doc.text(`Note: ${order.deliveryNotes}`, margin, y);
    y += 4;
  }

  autoTable(doc, {
    startY: y + 1,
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
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;
  if (finalY + 20 > pageHeight) {
    doc.addPage("a5", "portrait");
    finalY = 14;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(60, 60, 60);
  doc.text(
    `Packing Date: ${new Date().toLocaleDateString("en-IN")}`,
    margin,
    finalY + 8
  );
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
