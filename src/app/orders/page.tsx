"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, FileText, Package, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { downloadOrderInvoicePdf, InvoiceOrderData } from "@/lib/invoice-pdf";

interface OrderListItem extends InvoiceOrderData {
  id: string;
  status: string;
  items: {
    productName: string;
    productImage: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
}

export default function MyOrdersPage() {
  const router = useRouter();
  const { user, refreshCart, showToast } = useApp();
  const [tab, setTab] = useState<"ALL" | "B2C" | "B2B">("ALL");
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/orders?type=${tab}`)
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, [user, tab]);

  const handleReorder = async (orderId: string) => {
    const res = await fetch(`/api/orders/${orderId}/reorder`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      await refreshCart();
      showToast(`Added ${data.addedCount} item(s) to cart!`, "success", true);
    } else {
      showToast(data.error || "Failed to reorder", "error");
    }
  };

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#222222]">My Orders</h1>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 bg-[#EFF8E5] p-1 rounded-2xl mb-5 max-w-md">
          {(["ALL", "B2C", "B2B"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-xl text-xs md:text-sm font-bold transition ${
                tab === t ? "bg-[#478D19] text-white shadow-xs" : "text-[#28630E]"
              }`}
            >
              {t === "ALL" ? "All Orders" : `${t} Orders`}
            </button>
          ))}
        </div>

        {!user ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center">
            <p className="font-bold text-gray-700">Please login to view your orders.</p>
            <Link
              href="/login"
              className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-sm font-bold"
            >
              Login
            </Link>
          </div>
        ) : loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-10 text-center">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="font-bold text-gray-700">No orders found.</p>
            <Link
              href="/home"
              className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-sm font-bold"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={ord.items[0]?.productImage || "/images/products/tomato.svg"}
                      alt={ord.orderNumber}
                      className="w-14 h-14 rounded-xl bg-[#FAFCF7] object-contain p-1 shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-sm md:text-base text-[#222222]">
                          Order ID: {ord.orderNumber}
                        </p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E]">
                          {ord.buyerAccountType}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                          weekday: "short",
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        · {ord.items.length} items
                      </p>
                      <span
                        className={`inline-block mt-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          ord.status === "DELIVERED"
                            ? "bg-green-100 text-green-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ord.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-base text-[#222222]">
                      ₹{ord.totalAmount}
                    </p>
                    <p className="text-[11px] text-gray-500">{ord.paymentStatus}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5EEDB]">
                  <Link
                    href={`/track/${ord.orderNumber}`}
                    className="px-3.5 py-1.5 rounded-xl bg-[#478D19] text-white text-xs font-bold hover:bg-[#28630E]"
                  >
                    Track Order
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadOrderInvoicePdf(ord)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E5EEDB] text-xs font-bold text-[#28630E] hover:bg-[#EFF8E5] flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" /> Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReorder(ord.id)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E5EEDB] text-xs font-bold text-[#222222] hover:bg-gray-50 flex items-center gap-1 ml-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reorder
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
