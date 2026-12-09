"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, MapPin, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

export default function AddressesPage() {
  const router = useRouter();
  const { user, refreshSession, setSelectedAddressId, showToast } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: "Home",
    fullName: user?.name || "",
    mobile: user?.mobile || "",
    houseNo: "",
    street: "",
    area: "",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500049",
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, isDefault: true }),
    });
    if (res.ok) {
      await refreshSession();
      setShowForm(false);
      showToast("Address added!");
    } else {
      const d = await res.json();
      showToast(d.error || "Failed to add address", "error");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/addresses?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshSession();
      showToast("Address deleted");
    }
  };

  const setDefault = async (id: string) => {
    const res = await fetch("/api/addresses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isDefault: true }),
    });
    if (res.ok) {
      setSelectedAddressId(id);
      await refreshSession();
      showToast("Default delivery address updated");
    }
  };

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-extrabold text-[#222222]">My Addresses</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="px-3.5 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add Address
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl border border-[#E5EEDB] p-4 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Label (Home / Office)"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="Full Name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="Mobile"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="House / Flat No"
                value={form.houseNo}
                onChange={(e) => setForm({ ...form, houseNo: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="Street"
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="Area"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="PIN Code"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold"
            >
              Save Address
            </button>
          </form>
        )}

        <div className="space-y-3">
          {(user?.addresses || []).map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-[#E5EEDB] p-4 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#478D19] mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-[#222222]">{a.label}</h3>
                    {a.isDefault && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#478D19]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {a.fullName} · {a.mobile}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {a.houseNo}, {a.street}, {a.area}, {a.city}, {a.state} - {a.pincode}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!a.isDefault && (
                  <button
                    type="button"
                    onClick={() => setDefault(a.id)}
                    className="text-xs font-semibold text-[#478D19] hover:underline flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Set Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  className="p-1.5 text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
