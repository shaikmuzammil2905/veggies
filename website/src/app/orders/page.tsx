"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, ChevronRight, FileText, Package, RotateCcw } from "lucide-react";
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

  const isAdmin = user?.role === "ADMIN";
  const effectiveTab = isAdmin
    ? tab
    : user?.accountType === "B2B"
    ? "B2B"
    : "B2C";

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch(`/api/orders?type=${effectiveTab}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active) setOrders(d.orders || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, effectiveTab]);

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
      <div className="max-w-3xl mx-auto animate-fade-up">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#1B2418]">My Orders</h1>
          <div className="w-9" />
        </div>

        {/* Show All/B2C/B2B tabs only for Admin; customers see strictly their own B2C or B2B orders */}
        {isAdmin ? (
          <div className="grid grid-cols-3 bg-[#F2F4F0] p-1 rounded-2xl mb-5 max-w-md mx-auto">
            {(["ALL", "B2C", "B2B"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`py-2 rounded-xl text-xs md:text-sm font-bold transition cursor-pointer ${
                  tab === t ? "bg-[#3D8B16] text-white shadow-xs" : "text-[#1B2418]"
                }`}
              >
                {t === "ALL" ? "All Orders" : `${t} Orders`}
              </button>
            ))}
          </div>
        ) : user ? (
          <div className="mb-5 flex justify-center">
            <span className="px-4 py-1.5 rounded-full bg-[#EFF8E5] border border-[#DCE8CF] text-xs font-bold text-[#28630E]">
              {user.accountType === "B2B" ? "B2B Business Orders" : "B2C Personal Orders"}
            </span>
          </div>
        ) : null}

        {!user ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center">
            <p className="font-bold text-gray-700">Please login to view your orders.</p>
            <Link
              href="/login"
              className="inline-block mt-4 px-6 py-2.5 rounded-full bg-[#478D19] text-white text-sm font-bold"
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
              className="inline-block mt-4 px-6 py-2.5 rounded-full bg-[#478D19] text-white text-sm font-bold"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs space-y-3 hover:shadow-md transition"
              >
                <Link
                  href={`/track/${ord.orderNumber}`}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={ord.items[0]?.productImage || "/images/products/tomato.svg"}
                      alt={ord.orderNumber}
                      className="w-16 h-16 rounded-2xl bg-[#FAFCF7] object-contain p-1 shrink-0"
                    />
                    <div>
                      <p className="font-extrabold text-sm md:text-base text-[#1B2418]">
                        Order ID: {ord.orderNumber}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                          weekday: "short",
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E]">
                        <CheckCircle2 className="w-3 h-3 text-[#478D19]" />
                        {ord.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <p className="font-extrabold text-base text-[#1B2418]">₹{ord.totalAmount}</p>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5EEDB]">
                  <Link
                    href={`/track/${ord.orderNumber}`}
                    className="px-3.5 py-1.5 rounded-full bg-[#478D19] text-white text-xs font-bold hover:bg-[#28630E]"
                  >
                    Track Order
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadOrderInvoicePdf(ord)}
                    className="px-3.5 py-1.5 rounded-full border border-[#DCE8CF] text-xs font-bold text-[#28630E] hover:bg-[#EFF8E5] flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReorder(ord.id)}
                    className="px-3.5 py-1.5 rounded-full border border-[#DCE8CF] text-xs font-bold text-[#1B2418] hover:bg-gray-50 flex items-center gap-1 ml-auto cursor-pointer"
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
