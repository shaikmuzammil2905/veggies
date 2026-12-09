"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ClipboardList, SlidersHorizontal } from "lucide-react";
import { notifyInventoryUpdated, subscribeInventoryUpdates } from "@/lib/inventory-sync";

interface LedgerEntry {
  id: string;
  transactionCode: string;
  transactionType: string;
  quantity: number;
  originalUnit: string;
  convertedQty: number;
  previousStock: number;
  updatedStock: number;
  notes?: string | null;
  actorName: string;
  createdAt: string;
  product: { id: string; name: string; salesUnit: string };
}

interface ReportSummary {
  period: string;
  purchaseCount: number;
  totalPurchaseQty: number;
  totalPurchaseAmount: number;
  salesCount: number;
  totalSalesQty: number;
  totalSalesAmount: number;
}

export function AdminInventoryLedger() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [products, setProducts] = useState<{ id: string; name: string; stock: number; salesUnit: string }[]>([]);
  const [period, setPeriod] = useState<"all" | "daily" | "weekly" | "monthly">("all");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [adjProductId, setAdjProductId] = useState("");
  const [adjNewStock, setAdjNewStock] = useState("");
  const [adjNotes, setAdjNotes] = useState("");
  const [adjMsg, setAdjMsg] = useState("");

  const load = useCallback(async () => {
    const [lRes, pRes] = await Promise.all([
      fetch(`/api/admin/inventory/ledger?period=${period}&type=${typeFilter}`, {
        cache: "no-store",
      }),
      fetch("/api/admin/products", { cache: "no-store" }),
    ]);
    if (lRes.ok) {
      const ld = await lRes.json();
      setEntries(ld.entries || []);
      setReport(ld.report || null);
    }
    if (pRes.ok) {
      const pd = await pRes.json();
      setProducts(pd.products || []);
    }
  }, [period, typeFilter]);

  useEffect(() => {
    load();
    return subscribeInventoryUpdates(load);
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjProductId) return;
    const confirmed = window.confirm(
      `Confirm manual stock adjustment to ${adjNewStock}? This will be permanently recorded in the Inventory Ledger.`
    );
    if (!confirmed) return;

    const res = await fetch("/api/admin/inventory/ledger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: adjProductId,
        newStock: Number(adjNewStock),
        notes: adjNotes || "Manual stock adjustment",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAdjMsg("Stock adjusted and logged.");
      setAdjNewStock("");
      setAdjNotes("");
      notifyInventoryUpdated();
      load();
    } else {
      setAdjMsg(data.error || "Adjustment failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-[#478D19]" />
            Inventory Ledger & Reports
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Complete audit trail of every Purchase, Sale, and Stock Adjustment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(["all", "daily", "weekly", "monthly"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${
                period === p
                  ? "bg-[#478D19] text-white"
                  : "bg-white border border-[#DCE8CF] text-[#1B2418]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {report && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs text-[#5C6B57]">Purchases ({report.purchaseCount})</p>
            <p className="text-xl font-bold text-[#28630E] mt-1">+{report.totalPurchaseQty}</p>
          </div>
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs text-[#5C6B57]">Purchase Spend</p>
            <p className="text-xl font-bold text-[#1B2418] mt-1">₹{report.totalPurchaseAmount}</p>
          </div>
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs text-[#5C6B57]">Sales ({report.salesCount})</p>
            <p className="text-xl font-bold text-[#E78A2D] mt-1">-{report.totalSalesQty}</p>
          </div>
          <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4">
            <p className="text-xs text-[#5C6B57]">Sales Revenue</p>
            <p className="text-xl font-bold text-[#1B2418] mt-1">₹{report.totalSalesAmount}</p>
          </div>
        </div>
      )}

      {/* Manual Stock Adjustment */}
      <form
        onSubmit={handleAdjust}
        className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3"
      >
        <h2 className="text-sm font-bold text-[#1B2418] flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#793D82]" />
          Confirmed Stock Adjustment
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={adjProductId}
            onChange={(e) => setAdjProductId(e.target.value)}
            required
            className="rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-xs"
          >
            <option value="">-- Select Product --</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Current: {p.stock} {p.salesUnit})
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.001"
            min="0"
            value={adjNewStock}
            onChange={(e) => setAdjNewStock(e.target.value)}
            placeholder="New exact stock"
            required
            className="rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={adjNotes}
            onChange={(e) => setAdjNotes(e.target.value)}
            placeholder="Reason for adjustment"
            className="rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#793D82] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            Adjust Stock
          </button>
        </div>
        {adjMsg && <p className="text-xs font-semibold text-[#28630E]">{adjMsg}</p>}
      </form>

      {/* Ledger Table */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1B2418]">Transaction Ledger</h2>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-1.5 text-xs font-semibold"
          >
            <option value="ALL">All Types</option>
            <option value="PURCHASE">Purchase</option>
            <option value="SALE">Sale</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#E5EEDB] text-[#5C6B57]">
                <th className="py-2 pr-3">Txn ID</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Entered</th>
                <th className="py-2 pr-3">Converted</th>
                <th className="py-2 pr-3">Prev → Updated</th>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Date & Time</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => (
                <tr key={row.id} className="border-b border-[#F3FAEB]">
                  <td className="py-2.5 pr-3 font-mono text-[11px]">{row.transactionCode}</td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1B2418]">{row.product.name}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        row.transactionType === "PURCHASE"
                          ? "bg-[#EFF8E5] text-[#28630E]"
                          : row.transactionType === "SALE"
                          ? "bg-[#FFF4EE] text-[#E78A2D]"
                          : "bg-[#F7F3FB] text-[#793D82]"
                      }`}
                    >
                      {row.transactionType}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    {row.quantity} {row.originalUnit}
                  </td>
                  <td className="py-2.5 pr-3 font-bold">
                    {row.convertedQty > 0 ? `+${row.convertedQty}` : row.convertedQty}{" "}
                    {row.product.salesUnit}
                  </td>
                  <td className="py-2.5 pr-3">
                    {row.previousStock} → <strong>{row.updatedStock}</strong> {row.product.salesUnit}
                  </td>
                  <td className="py-2.5 pr-3">{row.actorName}</td>
                  <td className="py-2.5 pr-3 text-[#5C6B57]">
                    {new Date(row.createdAt).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-[#5C6B57]">
                    No inventory transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
