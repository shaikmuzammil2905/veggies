"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import RiderShell from "@/components/RiderShell";
import { useApp } from "@/components/AppProvider";

interface NotifItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export default function RiderNotificationsPage() {
  const { showToast } = useApp();
  const [items, setItems] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const markAllRead = async () => {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (res.ok) {
      showToast("All notifications marked as read");
      await load();
    }
  };

  return (
    <RiderShell title="Notifications">
      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-extrabold text-lg text-[#0F2418]">Rider Alerts</h1>
          {items.some((n) => !n.isRead) && (
            <button
              onClick={markAllRead}
              className="px-3 py-1.5 rounded-xl bg-[#EAF7E9] text-[#075B20] text-xs font-bold flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </button>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500 border border-[#DCEFD9]">
            Loading alerts...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-[#DCEFD9] space-y-2">
            <Bell className="w-9 h-9 text-[#087C2C] mx-auto opacity-70" />
            <div className="font-bold text-sm text-[#0F2418]">No notifications yet</div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl p-4 border ${
                  n.isRead
                    ? "bg-white border-[#DCEFD9]"
                    : "bg-[#E6F6E8] border-[#A7DBA9]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-sm text-[#0F2418]">{n.title}</div>
                  <div className="text-[11px] text-gray-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
                <p className="text-xs text-gray-700 mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </RiderShell>
  );
}
