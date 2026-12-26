"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Check, RotateCcw, Save, Search } from "lucide-react";
import { useApp } from "./AppProvider";
import { formatUnitLabel } from "@/lib/pricing";

interface HotelOption {
  id: string;
  name: string;
  mobile: string | null;
  email: string | null;
  businessStatus: string;
  businessProfile?: {
    businessName: string;
    businessType: string;
    businessAddress: string;
    allowPayLater: boolean;
  } | null;
}

interface PricingProduct {
  id: string;
  name: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  primaryImage: string;
}

const BILLING_METHODS = [
  { id: "DIRECT_BILLING", label: "Direct Billing" },
  { id: "PAY_ON_DELIVERY", label: "Pay on Delivery" },
  { id: "ONLINE", label: "Online Payment" },
  { id: "CREDIT", label: "Approved Credit Billing" },
] as const;

export function AdminHotelPricingTab() {
  const { showToast } = useApp();
  const [hotels, setHotels] = useState<HotelOption[]>([]);
  const [products, setProducts] = useState<PricingProduct[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState("");
  const [hotelSearch, setHotelSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [customPrices, setCustomPrices] = useState<Record<string, string>>({});
  const [billingMethods, setBillingMethods] = useState<string[]>([
    "DIRECT_BILLING",
    "PAY_ON_DELIVERY",
    "ONLINE",
  ]);
  const [creditApproved, setCreditApproved] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingBulk, setSavingBulk] = useState(false);

  const loadData = useCallback(async (hotelId?: string) => {
    const url = hotelId
      ? `/api/admin/hotel-pricing?hotelId=${encodeURIComponent(hotelId)}`
      : "/api/admin/hotel-pricing";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const hList: HotelOption[] = data.hotels || [];
    setHotels(hList);
    setProducts(data.products || []);

    const activeId = hotelId || selectedHotelId || hList[0]?.id || "";
    if (!selectedHotelId && activeId) {
      setSelectedHotelId(activeId);
    }

    const cfg = data.selectedHotelConfig;
    if (cfg) {
      const nextMap: Record<string, string> = {};
      for (const [pid, val] of Object.entries(cfg.prices || {})) {
        nextMap[pid] = String(val);
      }
      setCustomPrices(nextMap);
      setBillingMethods(
        Array.isArray(cfg.billingMethods)
          ? cfg.billingMethods
          : ["DIRECT_BILLING", "PAY_ON_DELIVERY", "ONLINE"]
      );
      setCreditApproved(Boolean(cfg.creditApproved));
    }
  }, [selectedHotelId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredHotels = useMemo(() => {
    const q = hotelSearch.trim().toLowerCase();
    if (!q) return hotels;
    return hotels.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        (h.businessProfile?.businessName || "").toLowerCase().includes(q) ||
        (h.mobile || "").includes(q)
    );
  }, [hotels, hotelSearch]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, productSearch]);

  const handleSaveSingle = async (productId: string, customPriceVal: string | null) => {
    if (!selectedHotelId) return;
    setSavingId(productId);
    try {
      const res = await fetch("/api/admin/hotel-pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hotelId: selectedHotelId,
          productId,
          customPrice: customPriceVal === null || customPriceVal === "" ? null : Number(customPriceVal),
        }),
      });
      if (res.ok) {
        showToast(
          customPriceVal ? "Hotel custom price saved!" : "Reset to default B2B price!"
        );
        if (customPriceVal === null) {
          setCustomPrices((prev) => {
            const copy = { ...prev };
            delete copy[productId];
            return copy;
          });
        }
      } else {
        showToast("Failed to update hotel price", "error");
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveBulk = async () => {
    if (!selectedHotelId) return;
    setSavingBulk(true);
    try {
      const updates = Object.entries(customPrices).map(([productId, val]) => ({
        productId,
        customPrice: val.trim() === "" ? null : Number(val),
      }));
      const res = await fetch("/api/admin/hotel-pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId: selectedHotelId, updates }),
      });
      if (res.ok) {
        showToast("All hotel prices updated!");
      } else {
        showToast("Failed to save bulk prices", "error");
      }
    } finally {
      setSavingBulk(false);
    }
  };

  const handleSaveBilling = async () => {
    if (!selectedHotelId) return;
    const res = await fetch("/api/admin/hotel-pricing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hotelId: selectedHotelId,
        billingMethods,
        creditApproved,
      }),
    });
    if (res.ok) {
      showToast("Hotel billing methods updated!");
    } else {
      showToast("Failed to save billing config", "error");
    }
  };

  const selectedHotel = hotels.find((h) => h.id === selectedHotelId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#E78A2D]" />
            B2B Hotel Pricing &amp; Direct Billing
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Configure confidential per-hotel negotiated prices &amp; allowed billing methods. Hotels only see their own prices.
          </p>
        </div>
        {selectedHotelId && (
          <button
            type="button"
            onClick={handleSaveBulk}
            disabled={savingBulk}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#478D19] px-4 py-2 text-xs font-bold text-white hover:bg-[#387212] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingBulk ? "Saving..." : "Save All Prices for Hotel"}
          </button>
        )}
      </div>

      {/* Hotel Selector + Billing Config */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3">
          <label className="block text-xs font-bold text-[#1B2418]">
            1. Select &amp; Search B2B Hotel
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={hotelSearch}
              onChange={(e) => setHotelSearch(e.target.value)}
              placeholder="Search hotel name or mobile..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
          <select
            value={selectedHotelId}
            onChange={(e) => {
              setSelectedHotelId(e.target.value);
              void loadData(e.target.value);
            }}
            className="w-full rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2.5 text-sm font-semibold"
          >
            {filteredHotels.length === 0 && <option value="">No B2B hotels found</option>}
            {filteredHotels.map((h) => (
              <option key={h.id} value={h.id}>
                {h.businessProfile?.businessName || h.name} ({h.mobile}) — {h.businessStatus}
              </option>
            ))}
          </select>
          {selectedHotel && (
            <p className="text-[11px] text-gray-500">
              Address: {selectedHotel.businessProfile?.businessAddress || "–"}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1B2418]">
              2. Allowed Hotel Billing Methods
            </span>
            <button
              type="button"
              onClick={handleSaveBilling}
              disabled={!selectedHotelId}
              className="px-3 py-1.5 rounded-lg bg-[#EFF8E5] text-[#28630E] text-xs font-bold cursor-pointer"
            >
              Save Billing
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {BILLING_METHODS.map((m) => {
              const checked = billingMethods.includes(m.id);
              const disabled = m.id === "CREDIT" && !creditApproved;
              return (
                <label
                  key={m.id}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer ${
                    checked
                      ? "bg-[#EFF8E5] border-[#478D19] text-[#1E5C0A]"
                      : "bg-[#FAFCF7] border-[#DCE8CF] text-gray-600"
                  } ${disabled ? "opacity-50" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setBillingMethods((prev) => [...prev, m.id]);
                      } else {
                        setBillingMethods((prev) => prev.filter((x) => x !== m.id));
                      }
                    }}
                  />
                  <span className="font-semibold">{m.label}</span>
                </label>
              );
            })}
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#1B2418] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={creditApproved}
              onChange={(e) => setCreditApproved(e.target.checked)}
            />
            Approve Credit Billing for this Hotel
          </label>
        </div>
      </div>

      {/* Product Pricing Table */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#1B2418]">
            Product Pricing ({filteredProducts.length})
          </span>
          <div className="flex items-center gap-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-1.5 w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search product..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAFCF7] text-[#5C6B57] sticky top-0">
              <tr>
                <th className="p-2.5">Product</th>
                <th className="p-2.5">Default B2C</th>
                <th className="p-2.5">Default B2B</th>
                <th className="p-2.5">Custom Hotel Price (₹)</th>
                <th className="p-2.5">Effective / Discount</th>
                <th className="p-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3FAEB]">
              {filteredProducts.slice(0, 100).map((p) => {
                const customVal = customPrices[p.id] ?? "";
                const customNum = Number(customVal);
                const effective =
                  customVal !== "" && Number.isFinite(customNum) && customNum > 0
                    ? customNum
                    : p.b2bPrice;
                const discount = Math.max(0, Math.round((p.b2bPrice - effective) * 100) / 100);
                return (
                  <tr key={p.id}>
                    <td className="p-2.5">
                      <div className="flex items-center gap-2">
                        <img
                          src={p.primaryImage}
                          alt={p.name}
                          className="w-8 h-8 rounded-lg object-cover bg-[#FAFCF7]"
                        />
                        <div>
                          <p className="font-bold text-[#1B2418]">{p.name}</p>
                          <p className="text-[10px] text-gray-500">
                            Per {formatUnitLabel(p.unit)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-2.5 text-gray-600">₹{p.b2cPrice}</td>
                    <td className="p-2.5 font-semibold text-[#1B2418]">₹{p.b2bPrice}</td>
                    <td className="p-2.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={customVal}
                        onChange={(e) =>
                          setCustomPrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder={String(p.b2bPrice)}
                        className="w-28 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-2.5 py-1.5 text-xs font-bold"
                      />
                    </td>
                    <td className="p-2.5">
                      <span className="font-extrabold text-[#28630E]">
                        ₹{effective} / {formatUnitLabel(p.unit)}
                      </span>
                      {discount > 0 && (
                        <span className="block text-[10px] text-[#E78A2D] font-bold">
                          Save ₹{discount}
                        </span>
                      )}
                    </td>
                    <td className="p-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={savingId === p.id || !selectedHotelId}
                          onClick={() => void handleSaveSingle(p.id, customVal)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#478D19] text-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" /> Save
                        </button>
                        {customVal !== "" && (
                          <button
                            type="button"
                            disabled={savingId === p.id || !selectedHotelId}
                            onClick={() => void handleSaveSingle(p.id, null)}
                            className="px-2 py-1.5 rounded-lg border border-gray-200 text-gray-600 font-bold flex items-center gap-1 cursor-pointer"
                            title="Reset to Default B2B Price"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
