"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowUpFromLine, CheckCircle2, ShoppingBag } from "lucide-react";
import { formatRemainingStock } from "@/lib/handicraft-inventory";
import { notifyInventoryUpdated, subscribeInventoryUpdates } from "@/lib/inventory-sync";

interface ProductOption {
  id: string;
  name: string;
  purchaseUnit: string;
  salesUnit: string;
  conversionQty: number;
  b2cPrice: number;
  stock: number;
}

interface SaleRow {
  id: string;
  salesDate: string;
  customerName: string;
  salesQty: number;
  salesUnit: string;
  sellingPrice: number;
  totalAmount: number;
  notes?: string | null;
  product: { name: string };
}

export function AdminSalesEntry() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [productId, setProductId] = useState("");
  const [salesDate, setSalesDate] = useState(new Date().toISOString().slice(0, 10));
  const [customerName, setCustomerName] = useState("");
  const [salesQty, setSalesQty] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/inventory/sales", { cache: "no-store" }),
    ]);
    if (pRes.ok) {
      const pd = await pRes.json();
      const list: ProductOption[] = pd.products || [];
      setProducts(list);
      if (!productId && list[0]) {
        setProductId(list[0].id);
        setSellingPrice(String(list[0].b2cPrice || 0));
      }
    }
    if (sRes.ok) {
      const sd = await sRes.json();
      setSales(sd.sales || []);
    }
  }, [productId]);

  useEffect(() => {
    loadData();
    return subscribeInventoryUpdates(loadData);
  }, [loadData]);

  const selectedProduct = products.find((p) => p.id === productId);
  const qtyNum = Number(salesQty || 0);
  const priceNum = Number(sellingPrice || 0);
  const previewTotal = Math.round(qtyNum * priceNum * 1000) / 1000;
  const exceedsStock = selectedProduct ? qtyNum > selectedProduct.stock : false;

  const formattedAvail = selectedProduct
    ? formatRemainingStock(
        selectedProduct.stock,
        selectedProduct.purchaseUnit,
        selectedProduct.salesUnit,
        selectedProduct.conversionQty
      )
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (exceedsStock) {
      setMessage({
        type: "err",
        text: `Cannot sell ${qtyNum} ${selectedProduct?.salesUnit}. Available stock is ${selectedProduct?.stock} ${selectedProduct?.salesUnit}.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/inventory/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          salesDate,
          customerName,
          salesQty: qtyNum,
          sellingPrice: priceNum,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record sale");

      setSalesQty("");
      setNotes("");
      setMessage({
        type: "ok",
        text: `Sold ${data.sale.salesQty} ${data.sale.salesUnit}. Remaining: ${data.product.formattedStock.displayText}`,
      });
      notifyInventoryUpdated();
      await loadData();
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Sale failed",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
          <ShoppingBag className="w-6 h-6 text-[#E78A2D]" />
          Sales Entry (KG & Pieces)
        </h1>
        <p className="text-xs text-[#5C6B57]">
          Record customer sales in KG or Pieces. Stock is deducted atomically and never exceeds available inventory.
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
              onChange={(e) => {
                const id = e.target.value;
                setProductId(id);
                const prod = products.find((p) => p.id === id);
                if (prod) setSellingPrice(String(prod.b2cPrice || 0));
              }}
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2.5 text-sm"
            >
              <option value="">-- Choose Product --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock: {p.stock} {p.salesUnit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Sales Date *
            </label>
            <input
              type="date"
              value={salesDate}
              onChange={(e) => setSalesDate(e.target.value)}
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Heritage Boutique"
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Sales Quantity ({selectedProduct?.salesUnit || "KG"}) *
            </label>
            <div className="flex items-center rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] overflow-hidden">
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={salesQty}
                onChange={(e) => setSalesQty(e.target.value)}
                placeholder="e.g. 112.5"
                required
                className="w-full px-3 py-2 text-sm bg-transparent outline-none"
              />
              <span className="px-3 py-2 bg-[#EFF8E5] text-xs font-bold text-[#28630E] border-l border-[#DCE8CF]">
                {selectedProduct?.salesUnit || "KG"}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">
              Selling Price (₹ per {selectedProduct?.salesUnit || "KG"}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              required
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2418] mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Invoice / delivery remarks..."
              className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {selectedProduct && formattedAvail && (
          <div className="rounded-xl bg-[#EFF8E5] border border-[#DCE8CF] p-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-[#28630E]">
              Available: <strong>{selectedProduct.stock} {selectedProduct.salesUnit}</strong> (
              {formattedAvail.displayText})
            </span>
            <span className="font-bold text-[#1B2418]">Total Sale: ₹{previewTotal}</span>
          </div>
        )}

        {exceedsStock && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-bold text-[#DC2626]">
            Sales quantity ({qtyNum} {selectedProduct?.salesUnit}) cannot exceed available stock ({selectedProduct?.stock} {selectedProduct?.salesUnit}).
          </div>
        )}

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
          disabled={submitting || !productId || exceedsStock}
          className="inline-flex items-center gap-2 rounded-xl bg-[#E78A2D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#cf761d] disabled:opacity-50"
        >
          <ArrowUpFromLine className="w-4 h-4" />
          {submitting ? "Recording Sale..." : "Record Sale & Deduct Stock"}
        </button>
      </form>

      {/* Sales History */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-5">
        <h2 className="text-base font-bold text-[#1B2418] mb-3">Sales History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#E5EEDB] text-[#5C6B57]">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Sold Qty</th>
                <th className="py-2 pr-3">Price</th>
                <th className="py-2 pr-3">Total (₹)</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((row) => (
                <tr key={row.id} className="border-b border-[#F3FAEB]">
                  <td className="py-2.5 pr-3">
                    {new Date(row.salesDate).toLocaleDateString("en-IN")}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1B2418]">
                    {row.product.name}
                  </td>
                  <td className="py-2.5 pr-3">{row.customerName}</td>
                  <td className="py-2.5 pr-3 font-bold text-[#E78A2D]">
                    -{row.salesQty} {row.salesUnit}
                  </td>
                  <td className="py-2.5 pr-3">₹{row.sellingPrice}</td>
                  <td className="py-2.5 pr-3 font-semibold">₹{row.totalAmount}</td>
                </tr>
              ))}
              {sales.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#5C6B57]">
                    No sales recorded yet.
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
