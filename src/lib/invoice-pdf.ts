import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface InvoiceOrderData {
  orderNumber: string;
  createdAt: string;
  buyerAccountType: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  taxAmount: number;
  totalAmount: number;
  deliveryDate: string;
  deliverySlotLabel: string;
  addressSnapshot: string;
  invoice?: {
    invoiceNumber: string;
    gstNumber?: string | null;
    issuedAt: string;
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
    lineTotal: number;
  }[];
}

export function downloadOrderInvoicePdf(order: InvoiceOrderData) {
  const doc = new jsPDF();
  const invNum = order.invoice?.invoiceNumber || `INV-${order.orderNumber}`;
  let addr: Record<string, string> = {};
  try {
    addr = JSON.parse(order.addressSnapshot || "{}");
  } catch {
    addr = {};
  }

  // Header
  doc.setFillColor(71, 141, 25);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("THE VEGGIES", 14, 14);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Fresh Vegetables for Homes, Restaurants & Hotels", 14, 21);

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("TAX INVOICE", 196, 15, { align: "right" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Invoice #: ${invNum}`, 196, 22, { align: "right" });

  // Customer & Order Meta
  doc.setTextColor(34, 34, 34);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Billed To:", 14, 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const buyerName =
    order.user?.businessProfile?.businessName || addr.fullName || order.user?.name || "Customer";
  doc.text(buyerName, 14, 46);
  doc.text(
    `${addr.houseNo || ""} ${addr.street || ""}, ${addr.area || ""}`.trim(),
    14,
    51
  );
  doc.text(`${addr.city || "Hyderabad"} - ${addr.pincode || ""}`, 14, 56);
  doc.text(`Mobile: ${addr.mobile || order.user?.mobile || ""}`, 14, 61);
  const gst = order.invoice?.gstNumber || order.user?.businessProfile?.gstNumber;
  if (gst) doc.text(`GSTIN: ${gst}`, 14, 66);

  doc.setFont("helvetica", "bold");
  doc.text("Order Details:", 130, 40);
  doc.setFont("helvetica", "normal");
  doc.text(`Order ID: ${order.orderNumber}`, 130, 46);
  doc.text(`Account Type: ${order.buyerAccountType}`, 130, 51);
  doc.text(`Delivery: ${order.deliveryDate}`, 130, 56);
  doc.text(`Payment: ${order.paymentMethod} (${order.paymentStatus})`, 130, 61);

  autoTable(doc, {
    startY: 74,
    head: [["#", "Item", "Unit", "Qty", "Rate (INR)", "Total (INR)"]],
    body: order.items.map((item, idx) => [
      String(idx + 1),
      item.productName,
      item.unit,
      String(item.quantity),
      `Rs. ${item.unitPrice}`,
      `Rs. ${item.lineTotal}`,
    ]),
    headStyles: { fillColor: [71, 141, 25] },
    styles: { fontSize: 9 },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;

  doc.setFontSize(9);
  doc.text(`Subtotal: Rs. ${order.subtotal}`, 196, finalY + 10, { align: "right" });
  if (order.discount > 0) {
    doc.text(`B2B Savings: -Rs. ${order.discount}`, 196, finalY + 16, { align: "right" });
  }
  doc.text(`Delivery Charge: Rs. ${order.deliveryCharge}`, 196, finalY + 22, { align: "right" });
  doc.text(`Tax: Rs. ${order.taxAmount}`, 196, finalY + 28, { align: "right" });

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(40, 99, 14);
  doc.text(`Grand Total: Rs. ${order.totalAmount}`, 196, finalY + 36, { align: "right" });

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text("Thank you for shopping with THE VEGGIES!", 105, 285, { align: "center" });

  doc.save(`${invNum}.pdf`);
}
