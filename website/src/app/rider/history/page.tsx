"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, CheckCircle2, Clock, XCircle } from "lucide-react";
import RiderShell from "@/components/RiderShell";

interface HistoryItem {
  id: string;
  status: string;
  deliveredAt: string | null;
  assignedAt: string;
  failureReason: string | null;
  order: {
    orderNumber: string;
    total: number;
    user: { name: string };
  };
}

export default function RiderHistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      Promise.all([
        fetch("/api/rider/orders?filter=COMPLETED").then((r) => (r.ok ? r.json() : { assignments: [] })),
        fetch("/api/rider/orders?filter=CANCELLED").then((r) => (r.ok ? r.json() : { assignments: [] })),
      ])
        .then(([completed, failed]) => {
          const merged = [
            ...(completed.assignments || []),
            ...(failed.assignments || []),
          ].sort(
            (a, b) =>
              new Date(b.deliveredAt || b.assignedAt).getTime() -
              new Date(a.deliveredAt || a.assignedAt).getTime()
          );
          setItems(merged);
        })
        .finally(() => setLoading(false));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const deliveredCount = items.filter((i) => i.status === "DELIVERED").length;
  const failedCount = items.filter((i) => i.status === "FAILED").length;
  const totalValueDelivered = items
    .filter((i) => i.status === "DELIVERED")
    .reduce((s, i) => s + (i.order.total || 0), 0);
  const successRate =
    items.length > 0 ? Math.round((deliveredCount / items.length) * 100) : 100;

  return (
    <RiderShell title="Delivery History">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        {/* Past Delivery Performance Analysis */}
        <section className="bg-white rounded-3xl p-4 sm:p-5 border border-[#DCEFD9] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-sm text-[#075B20] flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" />
              Past Delivery Analysis
            </h2>
            <Link
              href="/rider/earnings"
              className="text-xs font-bold text-[#087C2C] hover:underline"
            >
              Earnings Analytics →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#F2FAF1] border border-[#D4EED3]">
              <div className="text-[11px] font-bold text-gray-500">Completed Trips</div>
              <div className="text-xl font-extrabold text-[#075B20] mt-0.5">
                {loading ? "–" : deliveredCount}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FFF6F6] border border-red-100">
              <div className="text-[11px] font-bold text-gray-500">Failed Trips</div>
              <div className="text-xl font-extrabold text-red-600 mt-0.5">
                {loading ? "–" : failedCount}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#EAF7E9] border border-[#C6E8C5]">
              <div className="text-[11px] font-bold text-gray-500">Success Rate</div>
              <div className="text-xl font-extrabold text-[#087C2C] mt-0.5">
                {loading ? "–" : `${successRate}%`}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#F6FBF5] border border-[#DCEFD9]">
              <div className="text-[11px] font-bold text-gray-500">Order Value Delivered</div>
              <div className="text-xl font-extrabold text-[#075B20] mt-0.5">
                ₹{loading ? "–" : totalValueDelivered.toFixed(0)}
              </div>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between">
          <h1 className="font-extrabold text-base sm:text-lg text-[#0F2418]">
            Completed & Failed Trips
          </h1>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500 border border-[#DCEFD9]">
            Loading delivery history...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-[#DCEFD9] space-y-2">
            <Clock className="w-9 h-9 text-[#087C2C] mx-auto opacity-70" />
            <div className="font-bold text-sm text-[#0F2418]">No past deliveries yet</div>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const isDelivered = item.status === "DELIVERED";
              return (
                <Link
                  key={item.id}
                  href={`/rider/orders/${item.order.orderNumber}`}
                  className="block bg-white rounded-2xl p-4 border border-[#DCEFD9] shadow-sm hover:border-[#087C2C] transition"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isDelivered
                            ? "bg-[#E6F6E8] text-[#087C2C]"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {isDelivered ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <XCircle className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="font-extrabold text-sm text-[#0F2418]">
                          #{item.order.orderNumber} • {item.order.user.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(item.deliveredAt || item.assignedAt).toLocaleString()}
                          {item.failureReason ? ` • ${item.failureReason}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-sm text-[#075B20]">
                        ₹{item.order.total.toFixed(0)}
                      </div>
                      <span
                        className={`text-[11px] font-bold ${
                          isDelivered ? "text-[#087C2C]" : "text-red-600"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </RiderShell>
  );
}
