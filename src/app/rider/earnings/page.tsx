"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, IndianRupee, TrendingUp, Wallet } from "lucide-react";
import RiderShell from "@/components/RiderShell";

interface EarningsResponse {
  summary: {
    today: number;
    weekly: number;
    monthly: number;
    lifetime: number;
    pendingSettlement: number;
    paidSettlement: number;
    completedDeliveries: number;
  };
  earnings: Array<{
    id: string;
    baseFee: number;
    distanceBonus: number;
    tipAmount: number;
    incentive: number;
    totalEarning: number;
    payoutStatus: string;
    createdAt: string;
    order: { orderNumber: string; total: number };
  }>;
}

export default function RiderEarningsPage() {
  const [data, setData] = useState<EarningsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      fetch("/api/rider/earnings")
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => setData(json))
        .finally(() => setLoading(false));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const earningsList = data?.earnings || [];
  const avgPerOrder =
    earningsList.length > 0
      ? Math.round((data?.summary.lifetime ?? 0) / earningsList.length)
      : 0;
  const maxBar = Math.max(...earningsList.map((e) => e.totalEarning), 1);

  return (
    <RiderShell title="Earnings & Payouts">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 space-y-5">
        <div className="bg-gradient-to-r from-[#075B20] to-[#129E42] rounded-3xl p-5 text-white shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs text-emerald-100 font-semibold">Lifetime Earnings</div>
            <div className="text-3xl font-extrabold mt-1">
              ₹{loading ? "–" : data?.summary.lifetime ?? 0}
            </div>
            <div className="text-xs text-emerald-100 mt-1">
              {data?.summary.completedDeliveries ?? 0} completed deliveries • Avg ₹{avgPerOrder}/trip
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Today", value: data?.summary.today ?? 0 },
            { label: "This Week", value: data?.summary.weekly ?? 0 },
            { label: "This Month", value: data?.summary.monthly ?? 0 },
            { label: "Pending Payout", value: data?.summary.pendingSettlement ?? 0 },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-3.5 border border-[#DCEFD9] shadow-sm"
            >
              <div className="text-xs font-bold text-gray-500">{card.label}</div>
              <div className="text-xl font-extrabold text-[#075B20] mt-1">
                ₹{loading ? "–" : card.value}
              </div>
            </div>
          ))}
        </div>

        {/* Past Earnings Trend Analysis */}
        {!loading && earningsList.length > 0 && (
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#DCEFD9] shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-[#075B20] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4" />
                Past Trips Earnings Analysis
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#087C2C]">
                <TrendingUp className="w-3.5 h-3.5" />
                Settled: ₹{data?.summary.paidSettlement ?? 0}
              </span>
            </div>
            <div className="space-y-2.5">
              {earningsList.slice(0, 7).map((item) => {
                const pct = Math.max(12, Math.round((item.totalEarning / maxBar) * 100));
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0F2418]">
                        #{item.order.orderNumber} ({new Date(item.createdAt).toLocaleDateString()})
                      </span>
                      <span className="font-extrabold text-[#075B20]">₹{item.totalEarning}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#EAF7E9] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#087C2C] to-[#2BB656]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-white rounded-3xl border border-[#DCEFD9] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 font-extrabold text-sm text-[#0F2418] flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#087C2C]" />
            Per-Order Payout Ledger
          </div>
          {loading ? (
            <div className="p-6 text-center text-sm text-gray-500">Loading ledger...</div>
          ) : !earningsList.length ? (
            <div className="p-6 text-center text-sm text-gray-500">No earnings recorded yet.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {earningsList.map((e) => (
                <div key={e.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#0F2418]">
                      Order #{e.order.orderNumber}
                    </div>
                    <div className="text-xs text-gray-500">
                      Base ₹{e.baseFee} + Incentive ₹{e.incentive} •{" "}
                      {new Date(e.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-sm text-[#075B20]">
                      +₹{e.totalEarning}
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        e.payoutStatus === "PAID"
                          ? "bg-[#E6F6E8] text-[#087C2C]"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {e.payoutStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </RiderShell>
  );
}
