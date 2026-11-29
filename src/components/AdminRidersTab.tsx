"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bike, CheckCircle2, MapPin, Send, XCircle } from "lucide-react";
import { useApp } from "./AppProvider";

interface RiderRow {
  id: string;
  riderCode: string;
  approvalStatus: string;
  isOnline: boolean;
  vehicleType: string;
  vehicleNumber: string;
  vehicleModel?: string | null;
  licenseNumber?: string | null;
  currentLat?: number | null;
  currentLng?: number | null;
  user: { id: string; name: string; mobile: string; email?: string | null; isBlocked: boolean };
  assignments: { id: string; status: string; order: { orderNumber: string; totalAmount: number } }[];
  earnings: { amount: number; incentive: number }[];
}

interface UnassignedOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  user: { name: string; mobile: string };
}

export function AdminRidersTab() {
  const { showToast } = useApp();
  const [riders, setRiders] = useState<RiderRow[]>([]);
  const [unassigned, setUnassigned] = useState<UnassignedOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState("");
  const [selectedRider, setSelectedRider] = useState("");
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "ONLINE">("ALL");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/riders");
    if (res.ok) {
      const data = await res.json();
      setRiders(data.riders || []);
      setUnassigned(data.unassignedOrders || []);
      if (data.unassignedOrders?.length > 0 && !selectedOrder) {
        setSelectedOrder(data.unassignedOrders[0].id);
      }
      const approvedOnline = (data.riders || []).find(
        (r: RiderRow) => r.approvalStatus === "APPROVED"
      );
      if (approvedOnline && !selectedRider) {
        setSelectedRider(approvedOnline.id);
      }
    }
  }, [selectedOrder, selectedRider]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const updateRider = async (riderId: string, approvalStatus: string) => {
    const res = await fetch("/api/admin/riders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ riderId, approvalStatus }),
    });
    if (res.ok) {
      showToast(`Rider ${approvalStatus.toLowerCase()}!`);
      load();
    }
  };

  const assignOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/riders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: selectedOrder, riderId: selectedRider }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast("Order assigned to rider!");
      load();
    } else {
      showToast(data.error || "Failed to assign order", "error");
    }
  };

  const visibleRiders = riders.filter((r) => {
    if (filter === "PENDING") return r.approvalStatus === "PENDING";
    if (filter === "APPROVED") return r.approvalStatus === "APPROVED";
    if (filter === "ONLINE") return r.isOnline;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#1B2418] flex items-center gap-2">
          <Bike className="w-6 h-6 text-[#478D19]" /> Rider Management
        </h1>
        <div className="flex flex-wrap gap-2">
          {(["ALL", "PENDING", "APPROVED", "ONLINE"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                filter === f ? "bg-[#478D19] text-white" : "bg-white border border-[#DCE8CF]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Assign Order to Rider */}
      <form
        onSubmit={assignOrder}
        className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-3 shadow-xs"
      >
        <h2 className="font-bold text-sm text-[#1E5C0A]">Assign Order to Approved Rider</h2>
        {unassigned.length === 0 ? (
          <p className="text-xs text-gray-500">All active orders are currently assigned.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={selectedOrder}
              onChange={(e) => setSelectedOrder(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-xs"
            >
              {unassigned.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} · {o.user.name} (₹{o.totalAmount})
                </option>
              ))}
            </select>
            <select
              value={selectedRider}
              onChange={(e) => setSelectedRider(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-xs"
            >
              {riders
                .filter((r) => r.approvalStatus === "APPROVED")
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.user.name} ({r.riderCode}) · {r.isOnline ? "Online" : "Offline"}
                  </option>
                ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Assign Order
            </button>
          </div>
        )}
      </form>

      {/* Riders Table */}
      <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAFCF7] text-gray-600">
            <tr>
              <th className="p-3">Rider</th>
              <th className="p-3">Vehicle</th>
              <th className="p-3">Status</th>
              <th className="p-3">Live GPS</th>
              <th className="p-3">Deliveries / Earnings</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EEDB]">
            {visibleRiders.map((r) => {
              const totalEarn = r.earnings.reduce((s, e) => s + e.amount + e.incentive, 0);
              return (
                <tr key={r.id}>
                  <td className="p-3">
                    <p className="font-bold text-[#1B2418]">{r.user.name}</p>
                    <p className="text-[11px] text-gray-500">
                      {r.riderCode} · +91 {r.user.mobile}
                    </p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold">{r.vehicleType}</p>
                    <p className="text-[11px] text-gray-500">{r.vehicleNumber}</p>
                  </td>
                  <td className="p-3 space-y-1">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.approvalStatus === "APPROVED"
                          ? "bg-green-100 text-green-800"
                          : r.approvalStatus === "PENDING"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {r.approvalStatus}
                    </span>
                    <p className="text-[10px] font-semibold">
                      {r.isOnline ? "🟢 Online" : "⚪ Offline"}
                    </p>
                  </td>
                  <td className="p-3">
                    {r.currentLat && r.currentLng ? (
                      <a
                        href={`https://maps.google.com/?q=${r.currentLat},${r.currentLng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#478D19] font-bold flex items-center gap-1 hover:underline"
                      >
                        <MapPin className="w-3.5 h-3.5" /> Track GPS
                      </a>
                    ) : (
                      <span className="text-gray-400">No GPS ping</span>
                    )}
                  </td>
                  <td className="p-3">
                    <p className="font-bold">{r.assignments.length} assigned</p>
                    <p className="text-[11px] text-[#478D19] font-semibold">₹{totalEarn}</p>
                  </td>
                  <td className="p-3 flex flex-wrap gap-1.5">
                    {r.approvalStatus !== "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => updateRider(r.id, "APPROVED")}
                        className="px-2.5 py-1 rounded-lg bg-[#478D19] text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
                    )}
                    {r.approvalStatus === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => updateRider(r.id, "REJECTED")}
                        className="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    )}
                    {r.approvalStatus === "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => updateRider(r.id, "SUSPENDED")}
                        className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 font-bold cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
