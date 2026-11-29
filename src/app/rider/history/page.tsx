"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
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

  return (
    <RiderShell title="Delivery History">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-extrabold text-lg text-[#0F2418]">Completed & Failed Trips</h1>
          <Link
            href="/rider/earnings"
            className="text-xs font-bold text-[#087C2C] hover:underline"
          >
            View Earnings →
          </Link>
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
