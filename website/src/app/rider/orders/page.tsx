"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Clock, MapPin, Package, Search } from "lucide-react";
import RiderShell from "@/components/RiderShell";

interface RiderOrderItem {
  id: string;
  status: string;
  assignedAt: string;
  order: {
    id: string;
    orderNumber: string;
    total: number;
    paymentMethod: string;
    deliverySlot: string;
    deliveryAddressSnapshot: string;
    items: Array<{ id: string; quantity: number }>;
    user: { name: string; mobile: string };
  };
}

const TABS = [
  { key: "ALL", label: "All" },
  { key: "NEW", label: "New" },
  { key: "ONGOING", label: "Ongoing" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Failed" },
];

export default function RiderOrdersPage() {
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState<RiderOrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async (activeFilter: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rider/orders?filter=${activeFilter}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data.assignments || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOrders(filter);
    }, 0);
    return () => clearTimeout(t);
  }, [filter, loadOrders]);

  const parseAddr = (snap: string) => {
    try {
      const p = JSON.parse(snap);
      return [p.addressLine1, p.area, p.city].filter(Boolean).join(", ");
    } catch {
      return snap;
    }
  };

  const filtered = orders.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.order.orderNumber.toLowerCase().includes(q) ||
      item.order.user.name.toLowerCase().includes(q) ||
      parseAddr(item.order.deliveryAddressSnapshot).toLowerCase().includes(q)
    );
  });

  return (
    <RiderShell title="Assigned Orders">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer, or area..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#DCEFD9] text-sm focus:border-[#087C2C] outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition ${
                filter === tab.key
                  ? "bg-[#087C2C] text-white shadow-sm"
                  : "bg-white text-[#075B20] border border-[#DCEFD9] hover:bg-[#EAF7E9]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500 border border-[#DCEFD9]">
            Loading orders...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-[#DCEFD9] space-y-2">
            <Package className="w-9 h-9 text-[#087C2C] mx-auto opacity-70" />
            <div className="font-bold text-sm text-[#0F2418]">No orders found</div>
            <p className="text-xs text-gray-500">
              Try switching tabs or clearing your search query.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const totalQty = item.order.items.reduce((s, i) => s + i.quantity, 0);
              return (
                <Link
                  key={item.id}
                  href={`/rider/orders/${item.order.orderNumber}`}
                  className="block bg-white rounded-2xl p-4 border border-[#DCEFD9] shadow-sm hover:border-[#087C2C] transition"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-[#0F2418]">
                        #{item.order.orderNumber}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EAF7E9] text-[#075B20]">
                        {item.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-gray-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#087C2C]" />
                      {item.order.deliverySlot}
                    </span>
                  </div>

                  <div className="pt-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="font-bold text-sm text-[#0F2418] truncate">
                        {item.order.user.name}
                      </div>
                      <div className="text-xs text-gray-600 flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#087C2C] shrink-0" />
                        <span className="truncate">{parseAddr(item.order.deliveryAddressSnapshot)}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        {totalQty} items • {item.order.paymentMethod}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold text-[#075B20]">
                        ₹{item.order.total.toFixed(0)}
                      </div>
                      <span className="inline-flex items-center text-xs font-bold text-[#087C2C]">
                        Details <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </RiderShell>
  );
}
