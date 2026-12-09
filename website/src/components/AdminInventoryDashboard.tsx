"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Box,
  Layers,
  Package,
  RefreshCw,
  Search,
} from "lucide-react";
import { subscribeInventoryUpdates } from "@/lib/inventory-sync";

interface DashboardSummary {
  totalProducts: number;
  totalPurchasedBoxes: number;
  totalPurchasedKg: number;
  totalSoldKg: number;
  availableBoxes: number;
  remainingKg: number;
  totalPurchasedDozens: number;
  totalSoldPieces: number;
  remainingPieces: number;
  lowStockCount: number;
}

interface DashboardProduct {
  id: string;
  name: string;
  purchaseUnit: string;
  salesUnit: string;
  conversionQty: number;
  totalPurchasedBase: number;
  totalSoldBase: number;
  stock: number;
  minStockAlert: number;
  b2cPrice: number;
  b2bPrice: number;
  isLowStock: boolean;
  category?: { name: string };
  images?: { url: string }[];
  formattedStock: {
    fullUnits: number;
    remainder: number;
    decimalUnits: number;
    displayText: string;
    compactText: string;
  };
}

export function AdminInventoryDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [products, setProducts] = useState<DashboardProduct[]>([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<DashboardProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [lastSync, setLastSync] = useState<string>("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/inventory/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setSummary(data.summary);
      setProducts(data.products || []);
      setLowStockAlerts(data.lowStockAlerts || []);
      setLastSync(new Date().toLocaleTimeString("en-IN"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsub = subscribeInventoryUpdates(load);
    const interval = setInterval(load, 5000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [load]);

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.category?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418]">
            Handicraft Smart Inventory Dashboard
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Live DB sync {lastSync ? `• Last synced ${lastSync}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/purchases"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#478D19] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#387212]"
          >
            <ArrowDownToLine className="w-4 h-4" />
            New Purchase
          </Link>
          <Link
            href="/admin/sales"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E78A2D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#cf761d]"
          >
            <ArrowUpFromLine className="w-4 h-4" />
            New Sale
          </Link>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8CF] bg-white px-3 py-2 text-xs font-semibold text-[#1B2418] hover:bg-[#F3FAEB]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs font-medium text-[#5C6B57]">Total Products</p>
            <p className="mt-1 text-2xl font-bold text-[#1B2418]">{summary.totalProducts}</p>
          </div>
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs font-medium text-[#5C6B57]">Purchased Boxes / KG</p>
            <p className="mt-1 text-lg font-bold text-[#28630E]">
              {summary.totalPurchasedBoxes} Boxes ({summary.totalPurchasedKg} KG)
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs font-medium text-[#5C6B57]">Sold KG / Remaining KG</p>
            <p className="mt-1 text-lg font-bold text-[#1B2418]">
              {summary.totalSoldKg} / <span className="text-[#478D19]">{summary.remainingKg} KG</span>
            </p>
            <p className="text-[11px] text-[#5C6B57]">Avail: {summary.availableBoxes} Boxes</p>
          </div>
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs font-medium text-[#5C6B57]">Purchased Dozens / Sold Pcs</p>
            <p className="mt-1 text-lg font-bold text-[#793D82]">
              {summary.totalPurchasedDozens} Dz • {summary.totalSoldPieces} Pcs Sold
            </p>
            <p className="text-[11px] text-[#5C6B57]">Remaining: {summary.remainingPieces} Pcs</p>
          </div>
          <div className="rounded-2xl border border-[#FED7AA] bg-[#FFFBEB] p-4">
            <p className="text-xs font-medium text-[#B45309]">Low Stock Alerts</p>
            <p className="mt-1 text-2xl font-bold text-[#D97706]">{summary.lowStockCount}</p>
          </div>
        </div>
      )}

      {/* Low Stock Alerts Banner */}
      {lowStockAlerts.length > 0 && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#B91C1C]">
            <AlertTriangle className="w-4 h-4" />
            Low Stock Alerts ({lowStockAlerts.length})
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {lowStockAlerts.map((p) => (
              <span
                key={p.id}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B] border border-[#FECACA]"
              >
                {p.name}: {p.formattedStock.compactText} (Min: {p.minStockAlert} {p.salesUnit})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Search + Product-wise Stock */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1B2418] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#478D19]" />
            Product-wise Live Stock
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5C6B57] absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search handicraft product..."
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] pl-9 pr-3 py-2 text-xs outline-none focus:border-[#478D19]"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#5C6B57] py-6 text-center">Loading inventory...</p>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Package className="w-10 h-10 text-[#5C6B57] mx-auto opacity-60" />
            <p className="text-sm font-semibold text-[#1B2418]">
              No Handicraft products yet (Zero Stock)
            </p>
            <p className="text-xs text-[#5C6B57]">
              Add your first Box or Dozen handicraft product in Products, then record a Purchase.
            </p>
            <Link
              href="/admin/products"
              className="inline-block mt-2 rounded-xl bg-[#478D19] px-4 py-2 text-xs font-semibold text-white"
            >
              Go to Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((p) => {
              const purchasedOrig =
                p.conversionQty > 0
                  ? Math.round((p.totalPurchasedBase / p.conversionQty) * 1000) / 1000
                  : p.totalPurchasedBase;
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#E5EEDB] bg-[#FAFCF7] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#1B2418] text-sm">{p.name}</p>
                      <p className="text-[11px] text-[#5C6B57]">
                        {p.category?.name || "Handicraft"} • 1 {p.purchaseUnit} ={" "}
                        {p.conversionQty} {p.salesUnit}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        p.isLowStock
                          ? "bg-[#FEF2F2] text-[#DC2626]"
                          : "bg-[#EFF8E5] text-[#28630E]"
                      }`}
                    >
                      {p.stock} {p.salesUnit}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-white rounded-lg p-2.5 border border-[#E5EEDB]">
                    <div>
                      <span className="text-[#5C6B57] block text-[10px]">Purchased</span>
                      <span className="font-bold text-[#1B2418]">
                        {purchasedOrig} {p.purchaseUnit} ({p.totalPurchasedBase} {p.salesUnit})
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5C6B57] block text-[10px]">Sold</span>
                      <span className="font-bold text-[#E78A2D]">
                        {p.totalSoldBase} {p.salesUnit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5C6B57] block text-[10px]">Available</span>
                      <span className="font-bold text-[#28630E]">
                        {p.formattedStock.displayText}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
