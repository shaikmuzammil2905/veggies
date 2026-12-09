"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, ChevronLeft, Clock, FileText, Package, Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { downloadOrderInvoicePdf, InvoiceOrderData } from "@/lib/invoice-pdf";

interface StatusHistoryItem {
  id: string;
  status: string;
  note?: string | null;
  createdAt: string;
}

interface OrderTrackData extends InvoiceOrderData {
  status: string;
  expectedDeliveryTime?: string | null;
  deliveryNotes?: string | null;
  statusHistory: StatusHistoryItem[];
}

const STAGES = [
  { key: "PLACED", label: "Order Placed", icon: Check },
  { key: "CONFIRMED", label: "Confirmed", icon: Check },
  { key: "PROCESSING", label: "Processing", icon: Package },
  { key: "PACKED", label: "Packed", icon: Package },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Check },
];

export default function TrackOrderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderTrackData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${params.id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.order) {
          setOrder(d.order);
        } else if (typeof window !== "undefined") {
          const saved = localStorage.getItem(`veggies_order_${params.id}`);
          if (saved) setOrder(JSON.parse(saved));
        }
      })
      .catch(() => {
        if (typeof window !== "undefined") {
          const saved = localStorage.getItem(`veggies_order_${params.id}`);
          if (saved) setOrder(JSON.parse(saved));
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  const currentIdx = order
    ? Math.max(
        0,
        STAGES.findIndex((s) => s.key === order.status)
      )
    : 0;

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-2xl mx-auto animate-fade-up">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#1E5C0A]">Track Order</h1>
          <div className="w-9" />
        </div>

        {loading ? (
          <div className="h-80 rounded-3xl bg-gray-100 animate-pulse" />
        ) : !order ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center">
            <p className="font-bold text-gray-700">Order not found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Order ID Bar matching image copy 26.png */}
            <div className="rounded-3xl bg-white border border-[#DCE8CF] px-5 py-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm md:text-base font-extrabold text-[#1B2418]">
                    Order ID: <span className="text-[#1E5C0A]">{order.orderNumber}</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Placed on{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · Total: <strong>₹{order.totalAmount}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadOrderInvoicePdf(order)}
                  className="px-4 py-1.5 rounded-full bg-white border border-[#478D19] text-xs font-bold text-[#1E5C0A] hover:bg-[#EFF8E5] flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>
              </div>
              {order.items && order.items.length > 0 && (
                <div className="pt-2.5 border-t border-[#E5EEDB] flex flex-wrap gap-2">
                  {order.items.map((item, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-1 rounded-full bg-[#F5FAEE] border border-[#DCE8CF] text-[#1B2418] font-medium"
                    >
                      {item.productName} × {item.quantity} {item.unit}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Vertical Timeline with Individual Cards matching image copy 26.png */}
            <div className="space-y-0">
              {STAGES.map((stage, idx) => {
                const completed = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                const historyEntry = order.statusHistory.find((h) => h.status === stage.key);
                const Icon = stage.icon;

                return (
                  <div key={stage.key} className="flex gap-4 items-stretch">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
                          completed
                            ? "bg-[#478D19] text-white"
                            : "bg-gray-200 text-gray-400"
                        } ${isCurrent ? "ring-4 ring-[#DFF4C2]" : ""}`}
                      >
                        {completed ? <Icon className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                      </div>
                      {idx < STAGES.length - 1 && (
                        <div
                          className={`w-1 flex-1 min-h-[24px] ${
                            idx < currentIdx ? "bg-[#478D19]" : "bg-gray-200"
                          }`}
                        />
                      )}
                    </div>

                    <div
                      className={`flex-1 mb-3.5 rounded-3xl border px-5 py-3.5 shadow-2xs transition ${
                        isCurrent
                          ? "bg-[#EAF9D5] border-[#478D19]/40 shadow-sm"
                          : "bg-white border-[#DCE8CF]"
                      }`}
                    >
                      <p
                        className={`font-extrabold text-base ${
                          completed ? "text-[#1E5C0A]" : "text-gray-500"
                        }`}
                      >
                        {stage.label}
                      </p>
                      {historyEntry ? (
                        <>
                          <p className="text-xs text-gray-600 mt-0.5 font-medium">
                            {new Date(historyEntry.createdAt).toLocaleString("en-IN", {
                              weekday: "short",
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                          {historyEntry.note && (
                            <p className="text-xs text-[#28630E] mt-1 font-semibold">
                              {historyEntry.note}
                            </p>
                          )}
                        </>
                      ) : stage.key === "DELIVERED" ? (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Expected by {order.deliveryDate}
                          {order.expectedDeliveryTime ? `, ${order.expectedDeliveryTime}` : ""}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400 mt-0.5">Pending</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
