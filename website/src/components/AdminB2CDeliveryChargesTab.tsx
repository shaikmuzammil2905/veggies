"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Save, Trash2, Truck } from "lucide-react";
import { useApp } from "./AppProvider";
import type {
  B2CDeliveryChargeConfig,
  DistanceSlab,
  SpecialChargeRule,
} from "@/lib/s3-delivery-rules";

export function AdminB2CDeliveryChargesTab() {
  const { showToast } = useApp();
  const [config, setConfig] = useState<B2CDeliveryChargeConfig | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/b2c-delivery-charges", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setConfig(data.config);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!config) {
    return (
      <div className="p-8 text-center text-xs text-gray-500">
        Loading B2C Delivery Charge Configuration...
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/b2c-delivery-charges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok) {
        setConfig(data.config);
        showToast("B2C Delivery Charge rules saved!");
      } else {
        showToast(data.error || "Failed to save rules", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const addSlab = () => {
    const next: DistanceSlab = {
      id: `slab-${Date.now()}`,
      minKm: 0,
      maxKm: 3,
      charge: 0,
    };
    setConfig({ ...config, slabs: [...config.slabs, next] });
  };

  const addSpecial = () => {
    const next: SpecialChargeRule = {
      id: `sp-${Date.now()}`,
      label: "Late Night / Peak Charge",
      charge: 0,
      isActive: true,
    };
    setConfig({ ...config, specialCharges: [...config.specialCharges, next] });
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2418] flex items-center gap-2">
            <Truck className="w-6 h-6 text-[#478D19]" />
            B2C Delivery Charge Configuration
          </h1>
          <p className="text-xs text-[#5C6B57]">
            Mapbox road-distance billing for B2C customers only (Rule {config.version}). Never applies to B2B hotel orders.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#478D19] px-4 py-2 text-xs font-bold text-white hover:bg-[#387212] cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Configuration"}
        </button>
      </div>

      {/* Master Enable Toggle */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 flex items-center justify-between">
        <div>
          <p className="font-bold text-sm text-[#1B2418]">
            Enable Distance-Based B2C Delivery Charges
          </p>
          <p className="text-xs text-gray-500">
            Disabled by default until you configure your actual rates and enable it.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-xs">
          <input
            type="checkbox"
            checked={config.isEnabled}
            onChange={(e) => setConfig({ ...config, isEnabled: e.target.checked })}
            className="w-4 h-4"
          />
          {config.isEnabled ? "ENABLED" : "DISABLED"}
        </label>
      </div>

      {/* Core Parameters */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-4">
        <h2 className="font-bold text-sm text-[#1B2418]">
          Pickup Hub &amp; Base Rate Settings
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1">Pickup Hub Address</label>
            <input
              value={config.pickupAddress}
              onChange={(e) => setConfig({ ...config, pickupAddress: e.target.value })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Pickup Latitude</label>
            <input
              type="number"
              step="0.0001"
              value={config.pickupLat}
              onChange={(e) => setConfig({ ...config, pickupLat: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Pickup Longitude</label>
            <input
              type="number"
              step="0.0001"
              value={config.pickupLng}
              onChange={(e) => setConfig({ ...config, pickupLng: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Base Charge (₹)</label>
            <input
              type="number"
              min="0"
              value={config.baseCharge}
              onChange={(e) => setConfig({ ...config, baseCharge: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Base Distance (KM)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={config.baseDistanceKm}
              onChange={(e) => setConfig({ ...config, baseDistanceKm: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Per Extra KM (₹)</label>
            <input
              type="number"
              min="0"
              value={config.perExtraKmCharge}
              onChange={(e) => setConfig({ ...config, perExtraKmCharge: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Free Delivery Above (₹)</label>
            <input
              type="number"
              min="0"
              value={config.freeDeliveryAbove}
              onChange={(e) => setConfig({ ...config, freeDeliveryAbove: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Min Charge (₹)</label>
            <input
              type="number"
              min="0"
              value={config.minCharge}
              onChange={(e) => setConfig({ ...config, minCharge: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Max Charge (₹, 0=none)</label>
            <input
              type="number"
              min="0"
              value={config.maxCharge}
              onChange={(e) => setConfig({ ...config, maxCharge: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Max Delivery Radius (KM)</label>
            <input
              type="number"
              min="0"
              value={config.maxRadiusKm}
              onChange={(e) => setConfig({ ...config, maxRadiusKm: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Distance Slabs */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm text-[#1B2418]">Delivery Distance Slabs</h2>
          <button
            type="button"
            onClick={addSlab}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EFF8E5] text-[#28630E] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Slab
          </button>
        </div>
        {config.slabs.length === 0 ? (
          <p className="text-xs text-gray-400">No distance slabs configured yet.</p>
        ) : (
          <div className="space-y-2">
            {config.slabs.map((slab, idx) => (
              <div key={slab.id} className="grid grid-cols-4 gap-2 items-center text-xs">
                <input
                  type="number"
                  step="0.5"
                  placeholder="Min KM"
                  value={slab.minKm}
                  onChange={(e) => {
                    const next = [...config.slabs];
                    next[idx] = { ...slab, minKm: Number(e.target.value) };
                    setConfig({ ...config, slabs: next });
                  }}
                  className="rounded-xl border border-[#DCE8CF] px-3 py-2"
                />
                <input
                  type="number"
                  step="0.5"
                  placeholder="Max KM"
                  value={slab.maxKm}
                  onChange={(e) => {
                    const next = [...config.slabs];
                    next[idx] = { ...slab, maxKm: Number(e.target.value) };
                    setConfig({ ...config, slabs: next });
                  }}
                  className="rounded-xl border border-[#DCE8CF] px-3 py-2"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Charge ₹"
                  value={slab.charge}
                  onChange={(e) => {
                    const next = [...config.slabs];
                    next[idx] = { ...slab, charge: Number(e.target.value) };
                    setConfig({ ...config, slabs: next });
                  }}
                  className="rounded-xl border border-[#DCE8CF] px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      slabs: config.slabs.filter((s) => s.id !== slab.id),
                    })
                  }
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-start cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Special Charges */}
      <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm text-[#1B2418]">Special Delivery Charges</h2>
          <button
            type="button"
            onClick={addSpecial}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EFF8E5] text-[#28630E] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Special Charge
          </button>
        </div>
        {config.specialCharges.map((sc, idx) => (
          <div key={sc.id} className="grid grid-cols-4 gap-2 items-center text-xs">
            <input
              placeholder="Charge Label"
              value={sc.label}
              onChange={(e) => {
                const next = [...config.specialCharges];
                next[idx] = { ...sc, label: e.target.value };
                setConfig({ ...config, specialCharges: next });
              }}
              className="col-span-2 rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
            <input
              type="number"
              min="0"
              placeholder="₹"
              value={sc.charge}
              onChange={(e) => {
                const next = [...config.specialCharges];
                next[idx] = { ...sc, charge: Number(e.target.value) };
                setConfig({ ...config, specialCharges: next });
              }}
              className="rounded-xl border border-[#DCE8CF] px-3 py-2"
            />
            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  specialCharges: config.specialCharges.filter((s) => s.id !== sc.id),
                })
              }
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-start cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </form>
  );
}
