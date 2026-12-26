"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, CheckCircle2, PackagePlus, Plus, Trash2 } from "lucide-react";
import { notifyInventoryUpdated, subscribeInventoryUpdates } from "@/lib/inventory-sync";

interface ProductOption {
  id: string;
  name: string;
  purchaseUnit: string;
  salesUnit: string;
  conversionQty: number;
  purchasePrice: number;
  stock: number;
}

interface PurchaseRow {
  id: string;
  purchaseDate: string;
  supplierName: string;
  purchaseQty: number;
  purchaseUnit: string;
  conversionQty: number;
  convertedQty: number;
  unitPrice: number;
  subtotal?: number;
  expense1Label?: string | null;
  expense1Amount?: number;
  expense2Label?: string | null;
  expense2Amount?: number;
  totalAmount: number;
  notes?: string | null;
  product: { name: string; salesUnit: string };
}

interface EntryLine {
  key: string;
  productId: string;
  purchaseQty: string;
  purchaseUnit: string;
  conversionQty: string;
  unitPrice: string;
  expense1Amount: string;
  expense2Amount: string;
}

export function AdminPurchaseEntry() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [expense1Label, setExpense1Label] = useState("Hammali");
  const [expense2Label, setExpense2Label] = useState("Kiraya");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<EntryLine[]>([
    {
      key: "line-1",
      productId: "",
      purchaseQty: "",
      purchaseUnit: "KG",
      conversionQty: "1",
      unitPrice: "",
      expense1Amount: "0",
      expense2Amount: "0",
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const [pRes, hRes] = await Promise.all([
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/inventory/purchases", { cache: "no-store" }),
    ]);
    if (pRes.ok) {
      const pd = await pRes.json();
      const list: ProductOption[] = pd.products || [];
      setProducts(list);
      if (list[0]) {
        setLines((prev) =>
          prev.map((l, idx) =>
            idx === 0 && !l.productId
              ? {
                  ...l,
                  productId: list[0].id,
                  purchaseUnit: list[0].purchaseUnit || "KG",
                  conversionQty: String(list[0].conversionQty || 1),
                  unitPrice: String(list[0].purchasePrice || 0),
                }
              : l
          )
        );
      }
    }
    if (hRes.ok) {
      const hd = await hRes.json();
      setPurchases(hd.purchases || []);
    }
  }, []);

  useEffect(() => {
    loadData();
    return subscribeInventoryUpdates(loadData);
  }, [loadData]);

  const updateLine = (key: string, patch: Partial<EntryLine>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };

  const handleSelectProduct = (key: string, id: string) => {
    const prod = products.find((p) => p.id === id);
    updateLine(key, {
      productId: id,
      purchaseUnit: prod?.purchaseUnit || "KG",
      conversionQty: String(prod?.conversionQty || 1),
      unitPrice: String(prod?.purchasePrice || 0),
    });
  };

  const addLine = () => {
    const first = products[0];
    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}`,
        productId: first?.id || "",
        purchaseQty: "",
        purchaseUnit: first?.purchaseUnit || "KG",
        conversionQty: String(first?.conversionQty || 1),
        unitPrice: String(first?.purchasePrice || 0),
        expense1Amount: "0",
        expense2Amount: "0",
      },
    ]);
  };

  const removeLine = (key: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));
  };

  const lineTotals = lines.map((l) => {
    const qty = Number(l.purchaseQty || 0);
    const rate = Number(l.unitPrice || 0);
    const exp1 = Math.max(0, Number(l.expense1Amount || 0));
    const exp2 = Math.max(0, Number(l.expense2Amount || 0));
    const sub = Math.round(qty * rate * 100) / 100;
    const final = Math.round((sub + exp1 + exp2) * 100) / 100;
    return { sub, exp1, exp2, final };
  });

  const grandSubTotal = Math.round(lineTotals.reduce((s, t) => s + t.sub, 0) * 100) / 100;
  const grandExp1 = Math.round(lineTotals.reduce((s, t) => s + t.exp1, 0) * 100) / 100;
  const grandExp2 = Math.round(lineTotals.reduce((s, t) => s + t.exp2, 0) * 100) / 100;
  const grandFinalTotal = Math.round((grandSubTotal + grandExp1 + grandExp2) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const payloadItems = lines.map((l) => ({
        productId: l.productId,
        purchaseQty: Number(l.purchaseQty),
        purchaseUnit: l.purchaseUnit,
        conversionQty: Number(l.conversionQty || 1),
        unitPrice: Number(l.unitPrice || 0),
        expense1Label: expense1Label.trim() || "Hammali",
        expense1Amount: Number(l.expense1Amount || 0),
        expense2Label: expense2Label.trim() || "Kiraya",
        expense2Amount: Number(l.expense2Amount || 0),
        notes,
      }));

      const res = await fetch("/api/admin/inventory/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purchaseDate,
          items: payloadItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record purchase");

      setLines((prev) => [
        {
          ...prev[0],
          purchaseQty: "",
          expense1Amount: "0",
          expense2Amount: "0",
        },
      ]);
      setNotes("");
      setMessage({
        type: "ok",
        text: `Recorded ${payloadItems.length} purchase item(s)! Final Total: ₹${grandFinalTotal}`,
      });
      notifyInventoryUpdated();
      await loadData();
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Purchase failed",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
            <PackagePlus className="w-6 h-6 text-[#478D19]" />
            Purchase Entry
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Item, Quantity, Rate, Custom Expenses ({expense1Label} / {expense2Label}), Sub Total & Final Total.
          </p>
        </div>
        <button
          type="button"
          onClick={addLine}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF8E5] border border-[#CFE8B8] px-3.5 py-2 text-xs font-bold text-[#28630E] hover:bg-[#E1F3CE] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Item Row
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#DCE8CF] bg-white p-5 space-y-4"
      >
        {/* Top Row: Date + 2 Editable Expense Column Headers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-[#E5EEDB]">
          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Purchase Date *
            </label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Expense 1 Heading (Editable)
            </label>
            <input
              type="text"
              value={expense1Label}
              onChange={(e) => setExpense1Label(e.target.value)}
              placeholder="e.g. Hammali"
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm font-semibold text-[#28630E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Expense 2 Heading (Editable)
            </label>
            <input
              type="text"
              value={expense2Label}
              onChange={(e) => setExpense2Label(e.target.value)}
              placeholder="e.g. Kiraya"
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm font-semibold text-[#28630E]"
            />
          </div>
        </div>

        {/* Columnar Purchase Rows: Item | Quantity | Rate | Expense 1 | Expense 2 | Sub Total | Final Total */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[820px]">
            <thead>
              <tr className="border-b border-[#E5EEDB] text-[#5C6B57]">
                <th className="py-2 pr-2 w-[24%]">Item Name *</th>
                <th className="py-2 pr-2 w-[18%]">Quantity & Unit *</th>
                <th className="py-2 pr-2 w-[12%]">Rate (₹) *</th>
                <th className="py-2 pr-2 w-[12%]">{expense1Label || "Expense 1"} (₹)</th>
                <th className="py-2 pr-2 w-[12%]">{expense2Label || "Expense 2"} (₹)</th>
                <th className="py-2 pr-2 w-[10%]">Sub Total</th>
                <th className="py-2 pr-2 w-[10%]">Final Total</th>
                <th className="py-2 w-[2%]"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3FAEB]">
              {lines.map((l, idx) => {
                const t = lineTotals[idx];
                return (
                  <tr key={l.key} className="align-top">
                    <td className="py-2.5 pr-2">
                      <select
                        value={l.productId}
                        onChange={(e) => handleSelectProduct(l.key, e.target.value)}
                        required
                        className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-2.5 py-2 text-xs font-semibold"
                      >
                        <option value="">-- Select Item --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.stock} {p.salesUnit})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 pr-2">
                      <div className="flex rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] overflow-hidden">
                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={l.purchaseQty}
                          onChange={(e) => updateLine(l.key, { purchaseQty: e.target.value })}
                          placeholder="Qty"
                          required
                          className="w-1/2 px-2.5 py-2 text-xs bg-transparent outline-none"
                        />
                        <select
                          value={l.purchaseUnit}
                          onChange={(e) => {
                            const u = e.target.value;
                            updateLine(l.key, {
                              purchaseUnit: u,
                              conversionQty: u === "Box" ? "25" : u === "Dozen" ? "12" : "1",
                            });
                          }}
                          className="w-1/2 border-l border-[#DCE8CF] bg-[#EFF8E5] px-1.5 py-2 text-xs font-semibold text-[#28630E] outline-none"
                        >
                          <option value="KG">KG</option>
                          <option value="Box">Box</option>
                          <option value="Dozen">Dozen</option>
                          <option value="Piece">Piece</option>
                        </select>
                      </div>
                    </td>
                    <td className="py-2.5 pr-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={l.unitPrice}
                        onChange={(e) => updateLine(l.key, { unitPrice: e.target.value })}
                        placeholder="Rate"
                        required
                        className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-2.5 py-2 text-xs"
                      />
                    </td>
                    <td className="py-2.5 pr-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={l.expense1Amount}
                        onChange={(e) => updateLine(l.key, { expense1Amount: e.target.value })}
                        placeholder="0"
                        className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-2.5 py-2 text-xs"
                      />
                    </td>
                    <td className="py-2.5 pr-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={l.expense2Amount}
                        onChange={(e) => updateLine(l.key, { expense2Amount: e.target.value })}
                        placeholder="0"
                        className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-2.5 py-2 text-xs"
                      />
                    </td>
                    <td className="py-3.5 pr-2 font-bold text-[#1B2418]">₹{t.sub}</td>
                    <td className="py-3.5 pr-2 font-extrabold text-[#28630E]">₹{t.final}</td>
                    <td className="py-2.5">
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLine(l.key)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                          title="Remove row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2418] mb-1">Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Batch or mandi notes..."
            className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
          />
        </div>

        {/* Totals Summary Bar */}
        <div className="rounded-xl bg-[#EFF8E5] border border-[#DCE8CF] p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#28630E]">
            <span>Sub Total: <b className="text-[#1B2418]">₹{grandSubTotal}</b></span>
            <span>{expense1Label || "Expense 1"}: <b className="text-[#1B2418]">₹{grandExp1}</b></span>
            <span>{expense2Label || "Expense 2"}: <b className="text-[#1B2418]">₹{grandExp2}</b></span>
          </div>
          <span className="font-extrabold text-base text-[#1E5C0A]">
            Final Total: ₹{grandFinalTotal}
          </span>
        </div>

        {message && (
          <div
            className={`rounded-xl p-3 text-xs font-semibold flex items-center gap-2 ${
              message.type === "ok"
                ? "bg-[#EFF8E5] text-[#28630E]"
                : "bg-[#FEF2F2] text-[#DC2626]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || lines.every((l) => !l.productId)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#478D19] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#387212] disabled:opacity-50 cursor-pointer"
        >
          <ArrowDownToLine className="w-4 h-4" />
          {submitting ? "Saving Purchase..." : "Save Purchase & Add Stock"}
        </button>
      </form>

      {/* Purchase History */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-5">
        <h2 className="text-base font-bold text-[#1B2418] mb-3">Purchase History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#E5EEDB] text-[#5C6B57]">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3">Qty</th>
                <th className="py-2 pr-3">Rate</th>
                <th className="py-2 pr-3">Expense 1</th>
                <th className="py-2 pr-3">Expense 2</th>
                <th className="py-2 pr-3">Sub Total</th>
                <th className="py-2 pr-3">Final Total</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((row) => (
                <tr key={row.id} className="border-b border-[#F3FAEB]">
                  <td className="py-2.5 pr-3">
                    {new Date(row.purchaseDate).toLocaleDateString("en-IN")}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1B2418]">
                    {row.product.name}
                  </td>
                  <td className="py-2.5 pr-3">
                    {row.purchaseQty} {row.purchaseUnit}
                  </td>
                  <td className="py-2.5 pr-3">₹{row.unitPrice}</td>
                  <td className="py-2.5 pr-3">
                    {row.expense1Amount ? `${row.expense1Label || "Hammali"}: ₹${row.expense1Amount}` : "–"}
                  </td>
                  <td className="py-2.5 pr-3">
                    {row.expense2Amount ? `${row.expense2Label || "Kiraya"}: ₹${row.expense2Amount}` : "–"}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">
                    ₹{row.subtotal || Math.round(row.purchaseQty * row.unitPrice * 100) / 100}
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-[#28630E]">₹{row.totalAmount}</td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-[#5C6B57]">
                    No purchases recorded yet.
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
