"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { MapPin, Plus, Power, Warehouse as WarehouseIcon } from "lucide-react";

interface WarehouseItem {
  id: string;
  code: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  radiusKm: number;
  servicePincodes: string;
  isActive: boolean;
  _count?: { inventory: number; staff: number };
}

export default function AdminWarehousesPage() {
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("17.4948");
  const [lng, setLng] = useState("78.3996");
  const [radiusKm, setRadiusKm] = useState("10");
  const [pincodes, setPincodes] = useState("500049, 500084, 500032");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/warehouses", { cache: "no-store" });
      const data = await res.json();
      setWarehouses(data.warehouses || []);
    } catch {
      setWarehouses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          address,
          lat: Number(lat),
          lng: Number(lng),
          radiusKm: Number(radiusKm),
          servicePincodes: pincodes,
        }),
      });
      if (res.ok) {
        setName("");
        setAddress("");
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: WarehouseItem) => {
    await fetch("/api/admin/warehouses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
    });
    await load();
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1B2418]">
            Multi-Warehouse Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Add unlimited hubs (8–10 KM apart), configure service radius & pincodes for automatic nearest-warehouse order routing.
          </p>
        </div>

        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-[#E5EEDB] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-xs"
        >
          <input
            required
            placeholder="Warehouse Name (e.g., Miyapur Hub)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <input
            required
            placeholder="Full Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm md:col-span-2"
          />
          <input
            type="number"
            step="any"
            placeholder="Latitude"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <input
            type="number"
            step="any"
            placeholder="Longitude"
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <input
            type="number"
            step="0.5"
            placeholder="Service Radius (KM)"
            value={radiusKm}
            onChange={(e) => setRadiusKm(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
          />
          <input
            placeholder="Service Pincodes (comma separated)"
            value={pincodes}
            onChange={(e) => setPincodes(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm md:col-span-2"
          />
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 bg-[#478D19] hover:bg-[#387113] text-white font-bold text-sm rounded-xl py-2.5 px-4 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {saving ? "Adding..." : "Add Warehouse"}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <p className="text-sm text-gray-500">Loading warehouses...</p>
          ) : warehouses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-6 text-sm text-gray-500 md:col-span-2">
              No warehouses configured yet. Add your first hub above.
            </div>
          ) : (
            warehouses.map((w) => (
              <div
                key={w.id}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-5 flex flex-col justify-between gap-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center">
                      <WarehouseIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-[#1B2418]">
                        {w.name} <span className="text-xs text-gray-400">({w.code})</span>
                      </h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5" /> {w.address}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(w)}
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      w.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    {w.isActive ? "Active" : "Inactive"}
                  </button>
                </div>

                <div className="text-xs text-gray-600 grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                  <div>Radius: <b>{w.radiusKm} KM</b></div>
                  <div>Coords: <b>{w.lat.toFixed(3)}, {w.lng.toFixed(3)}</b></div>
                  <div className="col-span-2">
                    Pincodes: <b>{w.servicePincodes || "All within radius"}</b>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
