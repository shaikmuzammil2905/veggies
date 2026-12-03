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

function drawGreenLeafMark(doc: jsPDF, cx: number, cy: number) {
  // Stylized fresh twin-leaf icon in lime green
  doc.setFillColor(124, 214, 58);
  doc.ellipse(cx - 2.6, cy + 0.5, 2.8, 5.2, "F");
  doc.setFillColor(156, 232, 74);
  doc.ellipse(cx + 2.6, cy - 0.8, 2.5, 4.8, "F");
  doc.setDrawColor(16, 102, 26);
  doc.setLineWidth(0.45);
  doc.line(cx - 2.6, cy - 3, cx - 1, cy + 4.5);
  doc.line(cx + 2.6, cy - 4, cx + 0.8, cy + 4.5);
}

function drawInvoiceFooter(doc: jsPDF, pageWidth: number, pageHeight: number) {
  // Light green pill: "Thank you for choosing THE VEGGIES!"
  const bannerY = pageHeight - 40;
  doc.setDrawColor(98, 178, 58);
  doc.setLineWidth(0.5);
  doc.line(12, bannerY + 4, 52, bannerY + 4);
  doc.line(pageWidth - 52, bannerY + 4, pageWidth - 12, bannerY + 4);

  doc.setFillColor(222, 243, 212);
  doc.roundedRect(55, bannerY, 100, 8, 3, 3, "F");
  doc.setTextColor(18, 92, 26);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Thank you for choosing THE VEGGIES!", pageWidth / 2, bannerY + 5.5, {
    align: "center",
  });

  // Bottom green wave + Fresh Healthy Natural badge + Powered by strip
  doc.setFillColor(104, 198, 48);
  doc.rect(0, pageHeight - 21, pageWidth, 4, "F");
  doc.setFillColor(18, 104, 28);
  doc.rect(0, pageHeight - 17, pageWidth, 17, "F");

  // Fresh Healthy Natural pill
  doc.setFillColor(34, 128, 38);
  doc.roundedRect(pageWidth - 68, pageHeight - 25, 56, 7, 3.5, 3.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("Fresh  ·  Healthy  ·  Natural", pageWidth - 40, pageHeight - 20.4, {
    align: "center",
  });

  doc.setDrawColor(145, 215, 110);
  doc.setLineWidth(0.35);
  doc.line(14, pageHeight - 7.5, 76, pageHeight - 7.5);
  doc.line(pageWidth - 76, pageHeight - 7.5, pageWidth - 14, pageHeight - 7.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("Powered by: THE VEGGIES", pageWidth / 2, pageHeight - 6.3, {
    align: "center",
  });
}

/**
 * Builds the redesigned A4 Portrait Tax Invoice PDF matching image copy 45.png:
 * - Curved green THE VEGGIES header with leaf mark + TAX INVOICE
 * - Billed To pill + customer name/address on left, light-green invoice meta card on right
 * - 5-column table (#, Vegetable Name, Quantity [e.g. 3kg], Rate, Amount)
 * - Light-green Subtotal/Charge + dark-green Grand Total box
 * - Thank you banner & green footer (no signature lines)
 */
export function buildOrderInvoiceDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 12;
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  const invDate = new Date(
    order.invoice?.issuedAt || order.invoice?.createdAt || order.createdAt
  ).toLocaleDateString("en-IN");
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const gst = order.invoice?.gstNumber || order.user?.businessProfile?.gstNumber;
  const discount = order.discount ?? order.discountAmount ?? 0;
  const tax = order.taxAmount ?? 0;
  const driverName = order.riderAssignment?.rider?.user?.name || "Assigned Soon";

  // Top Green Header + Lime Accent Strip
  doc.setFillColor(108, 198, 48);
  doc.rect(0, 0, pageWidth, 38, "F");
  doc.setFillColor(16, 102, 26);
  doc.rect(0, 0, pageWidth, 35, "F");

  drawGreenLeafMark(doc, 22, 17);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("THE VEGGIES", 34, 13.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text("Fresh Farm Vegetables - Wholesale & B2B Supply", 34, 19.5);
  doc.text("Miyapur Central Hub, Hyderabad", 34, 24.8);
  doc.text("+91 99999 99999", 34, 29.8);

  // Vertical divider in header
  doc.setDrawColor(145, 215, 110);
  doc.setLineWidth(0.4);
  doc.line(136, 7, 136, 29);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("TAX INVOICE", 142, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Invoice: ${invNum}`, 142, 21);
  doc.text(`Date: ${invDate}`, 142, 26.5);

  // Billed To (Left) & Meta Card (Right)
  const metaTop = 46;
  doc.setFillColor(24, 118, 32);
  doc.roundedRect(margin, metaTop, 32, 7.5, 2.5, 2.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Billed To:", margin + 16, metaTop + 5.2, { align: "center" });

  doc.setTextColor(20, 28, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  const wrappedName = doc.splitTextToSize(fullName, 90);
  doc.text(wrappedName, margin, metaTop + 15);
  let leftY = metaTop + 15 + wrappedName.length * 5.2;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  if (line1) {
    const wrappedAddr = doc.splitTextToSize(line1, 90);
    doc.text(wrappedAddr, margin, leftY);
    leftY += wrappedAddr.length * 4.4;
  }
  doc.text(cityPin, margin, leftY);
  leftY += 4.5;
  doc.text(`Ph: ${mobile}`, margin, leftY);
  if (gst) {
    leftY += 4.5;
    doc.text(`GSTIN: ${gst}`, margin, leftY);
  }

  // Right Meta Box (light green)
  doc.setDrawColor(108, 198, 48);
  doc.setLineWidth(0.45);
  doc.line(112, metaTop + 1, 112, metaTop + 36);

  doc.setFillColor(234, 246, 228);
  doc.roundedRect(117, metaTop, pageWidth - margin - 117, 36, 3, 3, "F");

  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  const rxLabel = 122;
  const rxVal = 148;
  doc.text("Invoice No", rxLabel, metaTop + 7);
  doc.text(`: ${invNum}`, rxVal, metaTop + 7);
  doc.text("Invoice Date", rxLabel, metaTop + 13.5);
  doc.text(`: ${invDate}`, rxVal, metaTop + 13.5);
  doc.text("Delivery", rxLabel, metaTop + 20);
  doc.text(`: ${order.deliveryDate}`, rxVal, metaTop + 20);
  doc.text("Payment", rxLabel, metaTop + 26.5);
  doc.text(`: ${order.paymentMethod} (${order.paymentStatus})`, rxVal, metaTop + 26.5);
  doc.text("Driver", rxLabel, metaTop + 33);
  doc.text(`: ${driverName}`, rxVal, metaTop + 33);

  const tableStartY = Math.max(leftY + 8, metaTop + 42);

  // 5-Column Vegetable Table: Qty + Unit combined as single value (e.g. 3kg)
  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: margin, bottom: 48 },
    head: [["#", "Vegetable Name", "Quantity", "Rate", "Amount"]],
    body: order.items.map((item, idx) => {
      const lineTotal = item.lineTotal ?? item.totalPrice ?? item.quantity * item.unitPrice;
      const qtyUnit = `${item.quantity}${item.unit}`;
      return [
        String(idx + 1),
        item.productName,
        qtyUnit,
        formatInr(item.unitPrice),
        formatInr(lineTotal),
      ];
    }),
    headStyles: {
      fillColor: [16, 102, 26],
      textColor: [255, 255, 255],
      fontSize: 9.5,
      fontStyle: "bold",
      cellPadding: 3,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 9.2,
      cellPadding: 3,
      lineColor: [214, 232, 204],
      lineWidth: 0.25,
      overflow: "linebreak",
      textColor: [27, 36, 24],
    },
    columnStyles: {
      0: { cellWidth: 14, halign: "center" },
      1: { cellWidth: 74 },
      2: { cellWidth: 32, halign: "center", fontStyle: "bold" },
      3: { cellWidth: 32, halign: "right" },
      4: { cellWidth: 34, halign: "right", fontStyle: "bold" },
    },
  });

  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;

  if (finalY + 76 > pageHeight) {
    doc.addPage("a4", "portrait");
    finalY = 18;
  }

  // Totals Card (Light-green top + Dark-green Grand Total bar)
  const boxX = 104;
  const boxW = pageWidth - margin - boxX;
  const boxY = finalY + 8;

  const extraLines = (discount > 0 ? 1 : 0) + (tax > 0 ? 1 : 0);
  const topBoxH = 16 + extraLines * 6;

  doc.setFillColor(226, 243, 220);
  doc.roundedRect(boxX, boxY, boxW, topBoxH + 11, 3, 3, "F");

  doc.setTextColor(27, 36, 24);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  let ty = boxY + 6.5;
  doc.text("Subtotal:", boxX + 26, ty, { align: "right" });
  doc.text(formatInr(order.subtotal), pageWidth - margin - 4, ty, { align: "right" });
  ty += 6;

  if (discount > 0) {
    doc.text("Discount:", boxX + 26, ty, { align: "right" });
    doc.text(`-${formatInr(discount)}`, pageWidth - margin - 4, ty, { align: "right" });
    ty += 6;
  }

  doc.text("Delivery Charge:", boxX + 26, ty, { align: "right" });
  doc.text(formatInr(order.deliveryCharge), pageWidth - margin - 4, ty, { align: "right" });
  ty += 6;

  if (tax > 0) {
    doc.text("Tax:", boxX + 26, ty, { align: "right" });
    doc.text(formatInr(tax), pageWidth - margin - 4, ty, { align: "right" });
    ty += 6;
  }

  // Dark Green Grand Total Bar
  const grandY = boxY + topBoxH;
  doc.setFillColor(16, 102, 26);
  doc.roundedRect(boxX, grandY, boxW, 11, 2.5, 2.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("Grand Total:", boxX + 34, grandY + 7.5, { align: "right" });
  doc.text(formatInr(order.totalAmount), pageWidth - margin - 4, grandY + 7.5, {
    align: "right",
  });

  drawInvoiceFooter(doc, pageWidth, pageHeight);

  return doc;
}

/**
 * Builds a clean A4 Portrait Packing Slip PDF with combined Qty+Unit (e.g. 3kg)
 * and packing verification checkboxes.
 */
export function buildPackingSlipDoc(order: InvoiceOrderData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const slipNum = `PS-${order.orderNumber}`;
  const { fullName, line1, cityPin, mobile } = parseAddress(order);
  const driverName = order.riderAssignment?.rider?.user?.name || "Pending Assignment";
  const totalQty = order.items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  doc.setFillColor(108, 198, 48);
  doc.rect(0, 0, pageWidth, 32, "F");
  doc.setFillColor(16, 102, 26);
  doc.rect(0, 0, pageWidth, 29, "F");

  drawGreenLeafMark(doc, 22, 14.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("THE VEGGIES · PACKING SLIP", 34, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Slip #: ${slipNum}  |  Order ID: #${order.orderNumber}`, 34, 21);
  doc.text(`Delivery: ${order.deliveryDate}`, pageWidth - margin, 21, { align: "right" });

  let y = 40;
  doc.setFillColor(234, 246, 228);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 24, 3, 3, "F");
  doc.setTextColor(20, 28, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Deliver To: ${fullName} (Ph: ${mobile})`, margin + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`${line1}, ${cityPin}`, margin + 4, y + 13.5);
  doc.setFont("helvetica", "bold");
  doc.text(`Driver: ${driverName}`, margin + 4, y + 20);
  doc.text(
    `Items: ${order.items.length}  |  Total Qty: ${totalQty}`,
    pageWidth - margin - 4,
    y + 20,
    { align: "right" }
  );

  y += 28;
  if (order.deliveryNotes) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.text(`Note: ${order.deliveryNotes}`, margin, y);
    y += 6;
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 45 },
    head: [["Check", "#", "Vegetable Name", "Quantity"]],
    body: order.items.map((item, idx) => [
      "[   ]",
      String(idx + 1),
      item.productName,
      `${item.quantity}${item.unit}`,
    ]),
    headStyles: {
      fillColor: [16, 102, 26],
      textColor: [255, 255, 255],
      fontSize: 9.5,
      cellPadding: 3,
    },
    alternateRowStyles: {
      fillColor: [248, 252, 246],
    },
    styles: {
      fontSize: 9.2,
      cellPadding: 3,
      lineColor: [214, 232, 204],
      lineWidth: 0.25,
      textColor: [20, 20, 20],
    },
    columnStyles: {
      0: { cellWidth: 22, halign: "center", fontStyle: "bold" },
      1: { cellWidth: 16, halign: "center" },
      2: { cellWidth: 112 },
      3: { cellWidth: 36, halign: "right", fontStyle: "bold" },
    },
  });

  drawInvoiceFooter(doc, pageWidth, pageHeight);

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;
  if (finalY + 35 > pageHeight) {
    doc.addPage("a4", "portrait");
    drawInvoiceFooter(doc, pageWidth, pageHeight);
  }

  return doc;
}

export function downloadOrderInvoicePdf(order: InvoiceOrderData) {
  const doc = buildOrderInvoiceDoc(order);
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  doc.save(`${invNum}.pdf`);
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
