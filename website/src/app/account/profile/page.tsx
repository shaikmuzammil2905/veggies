"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

export default function ProfilePage() {
  const router = useRouter();
  const { user, refreshSession, showToast } = useApp();
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const displayName = name ?? user?.name ?? "";
  const displayEmail = email ?? user?.email ?? "";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: displayName, email: displayEmail }),
      });
      if (res.ok) {
        await refreshSession();
        showToast("Profile updated!");
      } else {
        showToast("Failed to update profile", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-extrabold text-[#222222]">My Profile</h1>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl border border-[#E5EEDB] p-6 space-y-4 shadow-xs"
        >
          <div>
            <label className="text-xs font-semibold text-gray-600">Full Name</label>
            <input
              required
              value={displayName}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Email</label>
            <input
              type="email"
              value={displayEmail}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Mobile</label>
            <input
              disabled
              value={user?.mobile || ""}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Account Type</label>
            <input
              disabled
              value={user?.accountType || "B2C"}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-2xl bg-[#478D19] text-white font-bold text-sm"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
