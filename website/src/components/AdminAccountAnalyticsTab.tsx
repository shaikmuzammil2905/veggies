"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, MapPin, Search, ShieldCheck, UserCheck, Users } from "lucide-react";

interface AccountRow {
  id: string;
  name: string;
  mobile: string | null;
  email: string | null;
  role: string;
  accountType: string;
  businessStatus: string;
  isBlocked: boolean;
  lat: number | null;
  lng: number | null;
  address: string;
  city: string;
  createdAt: string;
  lastLoginAt: string | null;
  businessProfile?: {
    businessName: string;
    businessType: string;
    allowPayLater: boolean;
  } | null;
  totalOrders: number;
  totalPurchaseValue: number;
  outstandingBilling: number;
}

interface AnalyticsSummary {
  admins: { total: number; active: number; inactive: number; recent: number };
  staff: { total: number; active: number; inactive: number; recent: number };
  b2b: { total: number; active: number; pending: number; approved: number; recent: number };
  b2c: { total: number; active: number; inactive: number; recent: number };
}

export function AdminAccountAnalyticsTab({
  onOpenAccountMap,
}: {
  onOpenAccountMap?: () => void;
}) {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [activeGroup, setActiveGroup] = useState<"ALL" | "ADMIN" | "STAFF" | "B2B" | "B2C">("ALL");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/account-analytics", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setAnalytics(data.analytics || null);
    setAccounts(data.accounts || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (activeGroup === "ADMIN" && a.role !== "ADMIN" && a.role !== "SUPER_ADMIN") return false;
      if (activeGroup === "STAFF" && a.role !== "STAFF") return false;
      if (activeGroup === "B2B" && !(a.role === "CUSTOMER" && a.accountType === "B2B")) return false;
      if (activeGroup === "B2C" && !(a.role === "CUSTOMER" && a.accountType === "B2C")) return false;
      if (statusFilter === "ACTIVE" && a.isBlocked) return false;
      if (statusFilter === "INACTIVE" && !a.isBlocked) return false;
      if (q) {
        const hay = `${a.id} ${a.name} ${a.mobile || ""} ${a.email || ""} ${a.businessProfile?.businessName || ""} ${a.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, activeGroup, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleActive = async (acc: AccountRow) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: acc.id, isBlocked: !acc.isBlocked }),
    });
    if (res.ok) void load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418]">
            Registered Account Analytics &amp; Management
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Live database counts across Admins, Staff, B2B Hotels, and B2C Customers. Click any card to filter.
          </p>
        </div>
        {onOpenAccountMap && (
          <button
            type="button"
            onClick={onOpenAccountMap}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF8E5] border border-[#CFE8B8] px-3.5 py-2 text-xs font-bold text-[#28630E] cursor-pointer"
          >
            <MapPin className="w-4 h-4" /> Open Account Location Map
          </button>
        )}
      </div>

      {/* 4 Main Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            setActiveGroup("ADMIN");
            setPage(1);
          }}
          className={`text-left rounded-2xl border p-4 bg-white transition cursor-pointer ${
            activeGroup === "ADMIN" ? "border-purple-600 ring-2 ring-purple-100" : "border-[#DCE8CF]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-700">Admin Accounts</span>
            <ShieldCheck className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2418] mt-1">
            {analytics?.admins.total ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Active: {analytics?.admins.active ?? 0} · Inactive: {analytics?.admins.inactive ?? 0} · Recent: {analytics?.admins.recent ?? 0}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveGroup("STAFF");
            setPage(1);
          }}
          className={`text-left rounded-2xl border p-4 bg-white transition cursor-pointer ${
            activeGroup === "STAFF" ? "border-blue-600 ring-2 ring-blue-100" : "border-[#DCE8CF]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700">Staff Accounts</span>
            <UserCheck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2418] mt-1">
            {analytics?.staff.total ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Active: {analytics?.staff.active ?? 0} · Inactive: {analytics?.staff.inactive ?? 0} · Recent: {analytics?.staff.recent ?? 0}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveGroup("B2B");
            setPage(1);
          }}
          className={`text-left rounded-2xl border p-4 bg-white transition cursor-pointer ${
            activeGroup === "B2B" ? "border-[#E78A2D] ring-2 ring-amber-100" : "border-[#DCE8CF]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#E78A2D]">B2B Hotel Customers</span>
            <Building2 className="w-4 h-4 text-[#E78A2D]" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2418] mt-1">
            {analytics?.b2b.total ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Approved: {analytics?.b2b.approved ?? 0} · Pending: {analytics?.b2b.pending ?? 0} · Recent: {analytics?.b2b.recent ?? 0}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveGroup("B2C");
            setPage(1);
          }}
          className={`text-left rounded-2xl border p-4 bg-white transition cursor-pointer ${
            activeGroup === "B2C" ? "border-[#478D19] ring-2 ring-green-100" : "border-[#DCE8CF]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#478D19]">B2C Customers</span>
            <Users className="w-4 h-4 text-[#478D19]" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2418] mt-1">
            {analytics?.b2c.total ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Active: {analytics?.b2c.active ?? 0} · Inactive: {analytics?.b2c.inactive ?? 0} · Recent: {analytics?.b2c.recent ?? 0}
          </p>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-[#DCE8CF]">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "ADMIN", "STAFF", "B2B", "B2C"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setActiveGroup(g);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                activeGroup === g
                  ? "bg-[#478D19] text-white"
                  : "bg-[#EFF8E5] text-[#28630E]"
              }`}
            >
              {g === "ALL" ? "All Accounts" : g}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-1.5">
            <Search className="w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, mobile, ID..."
              className="bg-transparent text-xs outline-none w-44"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive / Blocked</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAFCF7] text-[#5C6B57]">
            <tr>
              <th className="p-3">Account</th>
              <th className="p-3">Role / Type</th>
              <th className="p-3">Address &amp; Location</th>
              <th className="p-3">Orders &amp; Billing</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3FAEB]">
            {paged.map((a) => (
              <tr key={a.id}>
                <td className="p-3">
                  <p className="font-bold text-[#1B2418]">
                    {a.businessProfile?.businessName || a.name}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {a.mobile || "–"} · {a.email || "–"}
                  </p>
                  <p className="text-[10px] font-mono text-gray-400">{a.id}</p>
                </td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] font-bold">
                    {a.role} · {a.accountType}
                  </span>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Joined {new Date(a.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </td>
                <td className="p-3 max-w-xs">
                  <p className="truncate text-gray-700">{a.address}</p>
                  {a.lat && a.lng && (
                    <a
                      href={`https://maps.google.com/?q=${a.lat},${a.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-[#478D19] font-bold hover:underline inline-flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" /> View on Map
                    </a>
                  )}
                </td>
                <td className="p-3">
                  <p className="font-bold">{a.totalOrders} orders (₹{a.totalPurchaseValue})</p>
                  {a.outstandingBilling > 0 && (
                    <p className="text-[10px] text-amber-700 font-semibold">
                      Outstanding: ₹{a.outstandingBilling}
                    </p>
                  )}
                </td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      a.isBlocked ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"
                    }`}
                  >
                    {a.isBlocked ? "INACTIVE" : "ACTIVE"}
                  </span>
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => void toggleActive(a)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      a.isBlocked
                        ? "bg-[#478D19] text-white"
                        : "border border-red-200 text-red-600"
                    }`}
                  >
                    {a.isBlocked ? "Activate" : "Deactivate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-500">
            Page {page} of {totalPages} ({filtered.length} accounts)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg border border-[#DCE8CF] disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg border border-[#DCE8CF] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
