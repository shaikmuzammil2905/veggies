"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Download, FileText } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { downloadOrderInvoicePdf, InvoiceOrderData } from "@/lib/invoice-pdf";

export default function InvoicesPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<InvoiceOrderData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-extrabold text-[#222222]">Invoices</h1>
        </div>

        {loading ? (
          <div className="h-40 rounded-2xl bg-gray-100 animate-pulse" />
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center text-sm text-gray-500">
            No invoices available yet.
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.orderNumber}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-[#478D19]" />
                  <div>
                    <p className="font-bold text-sm text-[#222222]">
                      {o.invoice?.invoiceNumber || `INV-${o.orderNumber}`}
                    </p>
                    <p className="text-xs text-gray-500">
                      Order {o.orderNumber} · ₹{o.totalAmount}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadOrderInvoicePdf(o)}
                  className="px-3.5 py-2 rounded-xl bg-[#EFF8E5] text-[#28630E] text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
