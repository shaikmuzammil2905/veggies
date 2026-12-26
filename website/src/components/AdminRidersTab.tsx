"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  Plus,
  Send,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "./AppProvider";

interface PartnerRow {
  id: string;
  riderCode: string;
  approvalStatus: string;
  isOnline: boolean;
  vehicleType: string;
  vehicleNumber: string;
  currentLat?: number | null;
  currentLng?: number | null;
  user: { id: string; name: string; mobile: string; email?: string | null; isBlocked: boolean };
  credentials?: { username: string; mobile: string; password?: string };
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
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [unassigned, setUnassigned] = useState<UnassignedOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState("");
  const [selectedPartner, setSelectedPartner] = useState("");
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "ONLINE">("ALL");
  const [revealedCredsId, setRevealedCredsId] = useState<string | null>(null);
  const [analyticsPartner, setAnalyticsPartner] = useState<PartnerRow | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<"all" | "today" | "yesterday" | "week" | "month">("all");
  const [analyticsData, setAnalyticsData] = useState<{
    stats: {
      totalAssigned: number;
      totalAccepted: number;
      totalCompleted: number;
      pending: number;
      cancelled: number;
      todayCompleted: number;
      weekCompleted: number;
      monthCompleted: number;
      activeDelivery: { orderNumber: string; customerName: string; status: string } | null;
    };
    history: Array<{
      orderNumber: string;
      customerName: string;
      buyerAccountType: string;
      pickupAddress: string;
      deliveryAddress: string;
      assignedAt: string;
      deliveredAt: string | null;
      durationMinutes: number | null;
      status: string;
      orderAmount: number;
      deliveryCharge: number;
      partnerPayout: number;
    }>;
  } | null>(null);

  const openPartnerAnalytics = async (partner: PartnerRow, range = analyticsRange) => {
    setAnalyticsPartner(partner);
    setAnalyticsRange(range);
    const res = await fetch(
      `/api/admin/riders/${encodeURIComponent(partner.id)}/analytics?range=${range}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      setAnalyticsData(await res.json());
    }
  };

  // Create Partner Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    username: string;
    mobile: string;
    password: string;
  } | null>(null);
  const [createForm, setCreateForm] = useState({
    name: "",
    username: "",
    password: "",
    confirmPassword: "",
    mobile: "",
    email: "",
    vehicleType: "Bike",
    vehicleNumber: "",
    status: "ACTIVE",
  });

  // Edit Partner Modal
  const [editingPartner, setEditingPartner] = useState<PartnerRow | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    mobile: "",
    email: "",
    vehicleType: "",
    vehicleNumber: "",
    approvalStatus: "APPROVED",
  });

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<PartnerRow | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/riders");
    if (res.ok) {
      const data = await res.json();
      setPartners(data.riders || []);
      setUnassigned(data.unassignedOrders || []);
      if (data.unassignedOrders?.length > 0 && !selectedOrder) {
        setSelectedOrder(data.unassignedOrders[0].id);
      }
      const approved = (data.riders || []).find(
        (r: PartnerRow) => r.approvalStatus === "APPROVED"
      );
      if (approved && !selectedPartner) {
        setSelectedPartner(approved.id);
      }
    }
  }, [selectedOrder, selectedPartner]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const updateStatus = async (riderId: string, approvalStatus: string) => {
    const res = await fetch("/api/admin/riders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ riderId, approvalStatus }),
    });
    if (res.ok) {
      showToast(approvalStatus === "APPROVED" ? "Partner activated!" : "Partner deactivated!");
      load();
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createForm.password !== createForm.confirmPassword) {
      showToast("Password and Confirm Password do not match.", "error");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/admin/riders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE_PARTNER", ...createForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to create partner", "error");
        return;
      }
      setCreatedCreds(data.credentials);
      setCreateForm({
        name: "",
        username: "",
        password: "",
        confirmPassword: "",
        mobile: "",
        email: "",
        vehicleType: "Bike",
        vehicleNumber: "",
        status: "ACTIVE",
      });
      showToast("Partner account created!");
      load();
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartner) return;
    const res = await fetch("/api/admin/riders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ riderId: editingPartner.id, ...editForm }),
    });
    if (res.ok) {
      showToast("Partner details updated!");
      setEditingPartner(null);
      load();
    } else {
      showToast("Failed to update partner", "error");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !newPassword.trim()) return;
    const res = await fetch("/api/admin/riders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ riderId: resetTarget.id, newPassword: newPassword.trim() }),
    });
    if (res.ok) {
      showToast("Partner password reset successfully!");
      setResetTarget(null);
      setNewPassword("");
    } else {
      showToast("Failed to reset password", "error");
    }
  };

  const assignOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/riders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: selectedOrder, riderId: selectedPartner }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast("Order assigned to Partner!");
      load();
    } else {
      showToast(data.error || "Failed to assign order", "error");
    }
  };

  const visiblePartners = partners.filter((r) => {
    if (filter === "PENDING") return r.approvalStatus === "PENDING";
    if (filter === "APPROVED") return r.approvalStatus === "APPROVED";
    if (filter === "ONLINE") return r.isOnline;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#1B2418] flex items-center gap-2">
          <Truck className="w-6 h-6 text-[#478D19]" /> Partners / Riders
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCreatedCreds(null);
              setCreateOpen(true);
            }}
            className="px-4 py-2 rounded-full bg-[#478D19] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:bg-[#387113] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Partner
          </button>
          {(["ALL", "APPROVED", "PENDING", "ONLINE"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                filter === f ? "bg-[#478D19] text-white" : "bg-white border border-[#DCE8CF]"
              }`}
            >
              {f === "APPROVED" ? "ACTIVE" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Assign Order to Partner */}
      <form
        onSubmit={assignOrder}
        className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-3 shadow-xs"
      >
        <h2 className="font-bold text-sm text-[#1E5C0A]">Assign Order to Active Partner</h2>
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
                  #{o.orderNumber} · {o.user.name} (₹{o.totalAmount})
                </option>
              ))}
            </select>
            <select
              value={selectedPartner}
              onChange={(e) => setSelectedPartner(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-xs"
            >
              {partners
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

      {/* Mobile Partner Cards */}
      <div className="md:hidden space-y-3">
        {visiblePartners.map((r) => {
          const completed = r.assignments.filter((a) => a.status === "DELIVERED").length;
          const pending = r.assignments.length - completed;
          return (
            <div
              key={r.id}
              className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E5EEDB]">
                <div>
                  <p className="font-extrabold text-sm text-[#1B2418]">{r.user.name}</p>
                  <p className="text-[11px] text-gray-500">
                    Username: <b>{r.riderCode}</b> · +91 {r.user.mobile}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                    r.approvalStatus === "APPROVED"
                      ? "bg-green-100 text-green-800"
                      : r.approvalStatus === "PENDING"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {r.approvalStatus === "APPROVED" ? "ACTIVE" : r.approvalStatus}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>
                  {r.vehicleType} ({r.vehicleNumber})
                </span>
                <span className="font-semibold">
                  {r.assignments.length} total ({completed} done · {pending} pending)
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAFCF7] border border-[#E5EEDB] text-[11px] flex items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold text-[#1E5C0A]">Partner Login Credentials</p>
                  <p className="text-gray-700 font-mono truncate">
                    User: <b>{r.credentials?.username || r.riderCode}</b> · Mob: <b>{r.user.mobile}</b>
                  </p>
                  <p className="text-gray-700 font-mono">
                    Pass:{" "}
                    <b>
                      {r.credentials?.password
                        ? revealedCredsId === r.id
                          ? r.credentials.password
                          : "••••••••"
                        : "Set via Reset"}
                    </b>
                  </p>
                </div>
                {r.credentials?.password && (
                  <button
                    type="button"
                    onClick={() => setRevealedCredsId((prev) => (prev === r.id ? null : r.id))}
                    className="p-1.5 rounded-lg bg-white border border-[#DCE8CF] text-[#28630E] shrink-0 cursor-pointer"
                    title="Show / Hide Password"
                  >
                    {revealedCredsId === r.id ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPartner(r);
                    setEditForm({
                      name: r.user.name,
                      mobile: r.user.mobile,
                      email: r.user.email || "",
                      vehicleType: r.vehicleType,
                      vehicleNumber: r.vehicleNumber,
                      approvalStatus: r.approvalStatus,
                    });
                  }}
                  className="py-2 rounded-xl bg-[#EFF8E5] text-[#28630E] font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(r);
                    setNewPassword("");
                  }}
                  className="py-2 rounded-xl bg-amber-50 text-amber-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" /> Reset
                </button>
                {r.approvalStatus !== "APPROVED" ? (
                  <button
                    type="button"
                    onClick={() => updateStatus(r.id, "APPROVED")}
                    className="py-2 rounded-xl bg-[#478D19] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Activate
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateStatus(r.id, "SUSPENDED")}
                    className="py-2 rounded-xl border border-red-200 text-red-600 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3 h-3" /> Disable
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Partners Table (Desktop) */}
      <div className="hidden md:block bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAFCF7] text-gray-600">
            <tr>
              <th className="p-3">Partner</th>
              <th className="p-3">Credentials</th>
              <th className="p-3">Vehicle</th>
              <th className="p-3">Status</th>
              <th className="p-3">Orders</th>
              <th className="p-3">GPS</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EEDB]">
            {visiblePartners.map((r) => {
              const completed = r.assignments.filter((a) => a.status === "DELIVERED").length;
              const pending = r.assignments.length - completed;
              return (
                <tr key={r.id}>
                  <td className="p-3">
                    <p className="font-bold text-[#1B2418]">{r.user.name}</p>
                    <p className="text-[11px] text-gray-500">
                      Username: <b>{r.riderCode}</b> · +91 {r.user.mobile}
                    </p>
                  </td>
                  <td className="p-3 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <div>
                        <p className="text-gray-700">ID: <b>{r.credentials?.username || r.riderCode}</b></p>
                        <p className="text-gray-700">
                          Pass:{" "}
                          <b>
                            {r.credentials?.password
                              ? revealedCredsId === r.id
                                ? r.credentials.password
                                : "••••••••"
                              : "Set via Reset"}
                          </b>
                        </p>
                      </div>
                      {r.credentials?.password && (
                        <button
                          type="button"
                          onClick={() => setRevealedCredsId((prev) => (prev === r.id ? null : r.id))}
                          className="p-1 rounded bg-[#FAFCF7] border border-[#DCE8CF] text-[#28630E] cursor-pointer"
                          title="Show / Hide Password"
                        >
                          {revealedCredsId === r.id ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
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
                      {r.approvalStatus === "APPROVED" ? "ACTIVE" : r.approvalStatus}
                    </span>
                    <p className="text-[10px] font-semibold">
                      {r.isOnline ? "🟢 Online" : "⚪ Offline"}
                    </p>
                  </td>
                  <td className="p-3">
                    <p className="font-bold">{r.assignments.length} total</p>
                    <p className="text-[11px] text-gray-500">
                      {completed} done · {pending} pending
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
                        <MapPin className="w-3.5 h-3.5" /> Track
                      </a>
                    ) : (
                      <span className="text-gray-400">–</span>
                    )}
                  </td>
                  <td className="p-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPartner(r);
                        setEditForm({
                          name: r.user.name,
                          mobile: r.user.mobile,
                          email: r.user.email || "",
                          vehicleType: r.vehicleType,
                          vehicleNumber: r.vehicleNumber,
                          approvalStatus: r.approvalStatus,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#EFF8E5] text-[#28630E] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void openPartnerAnalytics(r)}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(r);
                        setNewPassword("");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" /> Reset Pass
                    </button>
                    {r.approvalStatus !== "APPROVED" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(r.id, "APPROVED")}
                        className="px-2.5 py-1 rounded-lg bg-[#478D19] text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Activate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStatus(r.id, "SUSPENDED")}
                        className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create Partner Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EEDB]">
              <h3 className="font-extrabold text-base text-[#1E5C0A]">Create Partner Account</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdCreds ? (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[#EFF8E5] border border-[#CFE8B8] space-y-1.5 text-xs">
                  <div className="font-extrabold text-[#1E5C0A] text-sm">
                    Partner Credentials Ready
                  </div>
                  <div>
                    Share these credentials with the Partner to sign in at <b>/partner/login</b>:
                  </div>
                  <div className="pt-1 font-mono bg-white p-3 rounded-xl border border-[#DCE8CF] space-y-1">
                    <div>Username: <b>{createdCreds.username}</b></div>
                    <div>Mobile: <b>{createdCreds.mobile}</b></div>
                    <div>Password: <b>{createdCreds.password}</b></div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreatePartner} className="space-y-3">
                <input
                  required
                  placeholder="Partner Full Name *"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    required
                    placeholder="Username (e.g. harish) *"
                    value={createForm.username}
                    onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    placeholder="Password *"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    placeholder="Confirm Password *"
                    value={createForm.confirmPassword}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, confirmPassword: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    placeholder="Mobile (10 digits) *"
                    value={createForm.mobile}
                    onChange={(e) => setCreateForm({ ...createForm, mobile: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                  <input
                    type="email"
                    placeholder="Email (Optional)"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    placeholder="Vehicle Type"
                    value={createForm.vehicleType}
                    onChange={(e) => setCreateForm({ ...createForm, vehicleType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                  <input
                    placeholder="Vehicle No."
                    value={createForm.vehicleNumber}
                    onChange={(e) => setCreateForm({ ...createForm, vehicleNumber: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                  <select
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm bg-white"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full py-3 rounded-xl bg-[#478D19] text-white text-xs font-bold hover:bg-[#387113] disabled:opacity-60"
                >
                  {creating ? "Creating Partner..." : "Create Partner & Generate Credentials"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit Partner Modal */}
      {editingPartner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EEDB]">
              <h3 className="font-extrabold text-base text-[#1E5C0A]">
                Edit Partner: {editingPartner.riderCode}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Partner Name"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Mobile"
                value={editForm.mobile}
                onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                placeholder="Email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Vehicle Type"
                value={editForm.vehicleType}
                onChange={(e) => setEditForm({ ...editForm, vehicleType: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                placeholder="Vehicle No."
                value={editForm.vehicleNumber}
                onChange={(e) => setEditForm({ ...editForm, vehicleNumber: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <select
              value={editForm.approvalStatus}
              onChange={(e) => setEditForm({ ...editForm, approvalStatus: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm bg-white"
            >
              <option value="APPROVED">Active</option>
              <option value="SUSPENDED">Inactive</option>
            </select>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EEDB]">
              <h3 className="font-extrabold text-base text-[#1E5C0A]">
                Reset Password · {resetTarget.user.name}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              type="text"
              minLength={6}
              placeholder="Enter New Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold"
            >
              Update Partner Password
            </button>
          </form>
        </div>
      )}

      {/* Individual Partner Analytics & History Modal */}
      {analyticsPartner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EEDB]">
              <div>
                <h3 className="font-extrabold text-base text-[#1E5C0A]">
                  {analyticsPartner.user.name} ({analyticsPartner.riderCode}) — Delivery Analytics
                </h3>
                <p className="text-xs text-gray-500">
                  Mobile: +91 {analyticsPartner.user.mobile} · {analyticsPartner.vehicleType} ({analyticsPartner.vehicleNumber})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAnalyticsPartner(null);
                  setAnalyticsData(null);
                }}
                className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {analyticsData && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB]">
                    <p className="text-gray-500">Assigned / Accepted</p>
                    <p className="text-lg font-extrabold text-[#1B2418]">
                      {analyticsData.stats.totalAssigned} / {analyticsData.stats.totalAccepted}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#EFF8E5] border border-[#CFE8B8]">
                    <p className="text-[#28630E]">Completed (Total)</p>
                    <p className="text-lg font-extrabold text-[#1E5C0A]">
                      {analyticsData.stats.totalCompleted}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB]">
                    <p className="text-gray-500">Today / Week / Month</p>
                    <p className="text-lg font-extrabold text-[#1B2418]">
                      {analyticsData.stats.todayCompleted} / {analyticsData.stats.weekCompleted} / {analyticsData.stats.monthCompleted}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                    <p className="text-amber-800">Pending / Cancelled</p>
                    <p className="text-lg font-extrabold text-amber-900">
                      {analyticsData.stats.pending} / {analyticsData.stats.cancelled}
                    </p>
                  </div>
                </div>

                {/* Date Filters */}
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "today", "yesterday", "week", "month"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => void openPartnerAnalytics(analyticsPartner, r)}
                      className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                        analyticsRange === r
                          ? "bg-[#478D19] text-white"
                          : "bg-[#EFF8E5] text-[#28630E]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                {/* History Table (includes Admin-Only Financial Details) */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FAFCF7] text-gray-600">
                      <tr>
                        <th className="p-2.5">Order</th>
                        <th className="p-2.5">Customer / Hotel</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Duration</th>
                        <th className="p-2.5">Order Amt (Admin)</th>
                        <th className="p-2.5">Del. Charge</th>
                        <th className="p-2.5">Partner Payout</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3FAEB]">
                      {analyticsData.history.map((h) => (
                        <tr key={h.orderNumber}>
                          <td className="p-2.5 font-bold">#{h.orderNumber}</td>
                          <td className="p-2.5">
                            <span className="font-semibold">{h.customerName}</span>
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-gray-100 text-[10px]">
                              {h.buyerAccountType}
                            </span>
                          </td>
                          <td className="p-2.5 font-bold text-[#28630E]">{h.status}</td>
                          <td className="p-2.5">
                            {h.durationMinutes ? `${h.durationMinutes} min` : "–"}
                          </td>
                          <td className="p-2.5 font-bold">₹{h.orderAmount}</td>
                          <td className="p-2.5">₹{h.deliveryCharge}</td>
                          <td className="p-2.5 font-bold text-[#478D19]">₹{h.partnerPayout}</td>
                        </tr>
                      ))}
                      {analyticsData.history.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-4 text-center text-gray-400">
                            No deliveries found for this period.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
