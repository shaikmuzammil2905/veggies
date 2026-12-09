"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, CheckCircle2, PackagePlus } from "lucide-react";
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
  totalAmount: number;
  notes?: string | null;
  product: { name: string; salesUnit: string };
}

export function AdminPurchaseEntry() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [productId, setProductId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [supplierName, setSupplierName] = useState("");
  const [purchaseQty, setPurchaseQty] = useState("");
  const [purchaseUnit, setPurchaseUnit] = useState("Box");
  const [conversionQty, setConversionQty] = useState("25");
  const [unitPrice, setUnitPrice] = useState("");
  const [notes, setNotes] = useState("");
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
      if (!productId && list[0]) {
        setProductId(list[0].id);
        setPurchaseUnit(list[0].purchaseUnit || "Box");
        setConversionQty(String(list[0].conversionQty || 25));
        setUnitPrice(String(list[0].purchasePrice || 0));
      }
    }
    if (hRes.ok) {
      const hd = await hRes.json();
      setPurchases(hd.purchases || []);
    }
  }, [productId]);

  useEffect(() => {
    loadData();
    return subscribeInventoryUpdates(loadData);
  }, [loadData]);

  const selectedProduct = products.find((p) => p.id === productId);
  const qtyNum = Number(purchaseQty || 0);
  const convNum = Number(conversionQty || 1);
  const priceNum = Number(unitPrice || 0);
  const previewConverted =
    purchaseUnit === "Box" || purchaseUnit === "Dozen"
      ? Math.round(qtyNum * convNum * 1000) / 1000
      : Math.round(qtyNum * 1000) / 1000;
  const previewTotal = Math.round(qtyNum * priceNum * 1000) / 1000;

  const handleSelectProduct = (id: string) => {
    setProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setPurchaseUnit(prod.purchaseUnit || "Box");
      setConversionQty(String(prod.conversionQty || 25));
      setUnitPrice(String(prod.purchasePrice || 0));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/inventory/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          purchaseDate,
          supplierName,
          purchaseQty: qtyNum,
          purchaseUnit,
          conversionQty: convNum,
          unitPrice: priceNum,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record purchase");

      setPurchaseQty("");
      setNotes("");
      setMessage({
        type: "ok",
        text: `Purchased ${data.purchase.purchaseQty} ${data.purchase.purchaseUnit} (+${data.purchase.convertedQty} ${selectedProduct?.salesUnit || "KG"}). Stock updated!`,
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
      <div>
        <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
          <PackagePlus className="w-6 h-6 text-[#478D19]" />
          Purchase Entry (Box & Dozen)
        </h1>
        <p className="text-xs text-[#5C6B57]">
          Record supplier purchases in Boxes, Dozens, KG, or Pieces with automatic stock conversion.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#DCE8CF] bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Select Product *
            </label>
            <select
              value={productId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2.5 text-sm"
            >
              <option value="">-- Choose Product --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Avail: {p.stock} {p.salesUnit})
                </option>
              ))}
            </select>
          </div>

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
              Supplier Name *
            </label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="e.g. Jaipur Artisan Co-op"
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>

          {/* Quantity + Purchase Unit combined in single line */}
          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Purchase Quantity & Unit *
            </label>
            <div className="flex rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] overflow-hidden">
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={purchaseQty}
                onChange={(e) => setPurchaseQty(e.target.value)}
                placeholder="10"
                required
                className="w-1/2 px-3 py-2 text-sm bg-transparent outline-none"
              />
              <select
                value={purchaseUnit}
                onChange={(e) => {
                  const u = e.target.value;
                  setPurchaseUnit(u);
                  if (u === "Box") setConversionQty("25");
                  else if (u === "Dozen") setConversionQty("12");
                  else setConversionQty("1");
                }}
                className="w-1/2 border-l border-[#DCE8CF] bg-[#EFF8E5] px-2.5 py-2 text-sm font-semibold text-[#28630E] outline-none"
              >
                <option value="Box">Box</option>
                <option value="Dozen">Dozen</option>
                <option value="KG">KG</option>
                <option value="Piece">Piece</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Conversion ({selectedProduct?.salesUnit || "KG"} per {purchaseUnit})
            </label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              value={conversionQty}
              onChange={(e) => setConversionQty(e.target.value)}
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Unit Price (₹ per {purchaseUnit}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2418] mb-1">Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Batch number, quality notes..."
            className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
          />
        </div>

        {/* Live Conversion Preview */}
        <div className="rounded-xl bg-[#EFF8E5] border border-[#DCE8CF] p-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-[#28630E]">
            Auto Conversion Preview: {qtyNum || 0} {purchaseUnit} × {convNum || 1} ={" "}
            <strong>
              {previewConverted} {selectedProduct?.salesUnit || "KG"}
            </strong>
          </span>
          <span className="font-bold text-[#1B2418]">Total Amount: ₹{previewTotal}</span>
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
          disabled={submitting || !productId}
          className="inline-flex items-center gap-2 rounded-xl bg-[#478D19] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#387212] disabled:opacity-50"
        >
          <ArrowDownToLine className="w-4 h-4" />
          {submitting ? "Recording Purchase..." : "Save Purchase & Add Stock"}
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
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Supplier</th>
                <th className="py-2 pr-3">Purchased</th>
                <th className="py-2 pr-3">Added Stock</th>
                <th className="py-2 pr-3">Total (₹)</th>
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
                  <td className="py-2.5 pr-3">{row.supplierName}</td>
                  <td className="py-2.5 pr-3">
                    {row.purchaseQty} {row.purchaseUnit}
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-[#28630E]">
                    +{row.convertedQty} {row.product.salesUnit}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">₹{row.totalAmount}</td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#5C6B57]">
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
