"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, ChevronLeft, Clock, Package, Truck } from "lucide-react";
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
  { key: "PLACED", label: "Placed", icon: Check },
  { key: "CONFIRMED", label: "Confirmed", icon: Check },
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
      .then((r) => r.json())
      .then((d) => setOrder(d.order || null))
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
          <h1 className="text-xl md:text-2xl font-extrabold text-[#1B2418]">Track Order</h1>
          <div className="w-9" />
        </div>

        {loading ? (
          <div className="h-80 rounded-3xl bg-gray-100 animate-pulse" />
        ) : !order ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center">
            <p className="font-bold text-gray-700">Order not found.</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-5 md:p-7 shadow-xs space-y-6">
            {/* Soft Green Order ID Bar matching image copy 13.png */}
            <div className="rounded-2xl bg-[#F5FAEE] border border-[#DCE8CF] px-4 py-3 flex items-center justify-between gap-3">
              <p className="text-sm md:text-base font-extrabold text-[#1B2418]">
                Order ID: {order.orderNumber}
              </p>
              <button
                type="button"
                onClick={() => downloadOrderInvoicePdf(order)}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DCE8CF] text-xs font-bold text-[#1E5C0A] hover:bg-[#EFF8E5] cursor-pointer"
              >
                View Invoice
              </button>
            </div>

            {/* Vertical Timeline */}
            <div className="space-y-0">
              {STAGES.map((stage, idx) => {
                const completed = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                const historyEntry = order.statusHistory.find((h) => h.status === stage.key);
                const Icon = stage.icon;

                return (
                  <div key={stage.key} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          completed
                            ? "bg-[#478D19] text-white"
                            : "bg-gray-200 text-gray-400"
                        } ${isCurrent ? "ring-4 ring-[#EFF8E5]" : ""}`}
                      >
                        {completed ? <Icon className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </div>
                      {idx < STAGES.length - 1 && (
                        <div
                          className={`w-0.5 h-14 ${
                            idx < currentIdx ? "bg-[#478D19]" : "bg-gray-200"
                          }`}
                        />
                      )}
                    </div>

                    <div
                      className={`pb-5 flex-1 ${
                        isCurrent
                          ? "bg-[#EFF8E5]/80 rounded-2xl px-3.5 py-2.5 -mt-1 mb-3"
                          : ""
                      }`}
                    >
                      <p
                        className={`font-bold text-sm md:text-base ${
                          completed ? "text-[#1B2418]" : "text-gray-400"
                        }`}
                      >
                        {stage.label}
                      </p>
                      {historyEntry ? (
                        <>
                          <p className="text-xs text-gray-600 mt-0.5">
                            {new Date(historyEntry.createdAt).toLocaleString("en-IN", {
                              weekday: "short",
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                          {historyEntry.note && (
                            <p className="text-xs text-[#28630E] mt-1 font-medium">
                              {historyEntry.note}
                            </p>
                          )}
                        </>
                      ) : stage.key === "DELIVERED" ? (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Expected by {order.deliveryDate}
                          {order.expectedDeliveryTime ? `, ${order.expectedDeliveryTime}` : ""}
                        </p>
                      ) : null}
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
