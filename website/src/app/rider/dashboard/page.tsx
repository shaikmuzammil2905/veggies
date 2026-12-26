"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  IndianRupee,
  MapPin,
  Navigation,
  Package,
  Phone,
  QrCode,
  Truck,
  X,
} from "lucide-react";
import RiderShell from "@/components/RiderShell";
import { useApp } from "@/components/AppProvider";
import MapboxRiderMap from "@/components/MapboxRiderMap";

interface AssignmentItem {
  id: string;
  orderId: string;
  status: string;
  pickupCode: string | null;
  deliveryOtp: string | null;
  assignedAt: string;
  order: {
    id: string;
    orderNumber: string;
    total: number;
    status: string;
    paymentMethod: string;
    deliveryAddressSnapshot: string;
    deliverySlot: string;
    items: Array<{ id: string; productName: string; quantity: number; unit: string }>;
    user: { id: string; name: string; mobile: string };
  };
}

interface DashboardData {
  rider: {
    id: string;
    name: string;
    isOnline: boolean;
    riderCode: string;
    currentLat: number | null;
    currentLng: number | null;
  };
  stats: {
    todaysOrders: number;
    completed: number;
    onTheWay: number;
    todaysEarnings: number;
  };
  activeOrders: AssignmentItem[];
}

export default function RiderDashboardPage() {
  const { showToast, refreshSession } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrInput, setQrInput] = useState("");
  const [verifyingQr, setVerifyingQr] = useState(false);
  const [locating, setLocating] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/rider/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadDashboard();
    }, 0);
    const poll = setInterval(() => {
      void loadDashboard();
    }, 5000);
    const onStatusChange = (e: Event) => {
      const detail = (e as CustomEvent<{ isOnline: boolean }>).detail;
      setData((prev) =>
        prev ? { ...prev, rider: { ...prev.rider, isOnline: detail.isOnline } } : prev
      );
    };
    window.addEventListener("rider-status-changed", onStatusChange);
    return () => {
      clearTimeout(t);
      clearInterval(poll);
      window.removeEventListener("rider-status-changed", onStatusChange);
    };
  }, [loadDashboard]);

  // Foreground real-time GPS tracking while partner has an accepted/active delivery
  useEffect(() => {
    const activeDelivery = data?.activeOrders?.find(
      (o) => o.status !== "ASSIGNED" && o.status !== "DELIVERED"
    );
    if (!activeDelivery || typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }
    let lastSent = 0;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastSent < 10000) return;
        lastSent = now;
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        void fetch("/api/rider/dashboard", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentLat: lat, currentLng: lng }),
        });
        void fetch("/api/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat,
            lng,
            accuracy: pos.coords.accuracy,
            isOnline: true,
            activeOrderId: activeDelivery.order.id,
            activeOrderNumber: activeDelivery.order.orderNumber,
            deliveryStatus: activeDelivery.status,
          }),
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [data?.activeOrders]);

  const handleSyncGps = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported on this device", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch("/api/rider/dashboard", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              currentLat: pos.coords.latitude,
              currentLng: pos.coords.longitude,
            }),
          });
          if (res.ok) {
            await loadDashboard();
            await refreshSession();
            showToast("Live GPS location updated");
          }
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast("Please enable location permission to sync GPS", "error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const primaryOrder = data?.activeOrders?.[0] || null;

  const parseAddress = (snapshot: string) => {
    try {
      const parsed = JSON.parse(snapshot);
      return [parsed.addressLine1, parsed.area, parsed.city, parsed.pincode]
        .filter(Boolean)
        .join(", ");
    } catch {
      return snapshot;
    }
  };

  const handleQuickQrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryOrder) return;
    setVerifyingQr(true);
    try {
      const res = await fetch(`/api/rider/orders/${primaryOrder.order.orderNumber}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "PICKED_UP",
          qrCode: qrInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "QR verification failed");
      showToast("Order picked up successfully!");
      setQrModalOpen(false);
      setQrInput("");
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to verify QR", "error");
    } finally {
      setVerifyingQr(false);
    }
  };

  const firstName = data?.rider?.name?.split(" ")[0] || "Rider";
  const isOnline = data?.rider?.isOnline ?? false;

  return (
    <RiderShell>
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 space-y-5">
        {/* Welcome Banner matching reference */}
        <section className="relative rounded-3xl overflow-hidden shadow-md border border-[#C6E8C5] min-h-[168px] sm:min-h-[190px] flex items-center">
          <img
            src="/images/rider-hero.jpg"
            alt="The Veggies Delivery Partner"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#E6F6E5]/95 via-[#E6F6E5]/85 to-transparent" />
          <div className="relative z-10 p-5 sm:p-7 max-w-[65%]">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#075B20] tracking-tight">
              Hi {firstName} 👋
            </h1>
            <p className="text-sm sm:text-base font-semibold text-[#196E30] mt-1">
              {isOnline ? "You're Online" : "You're Offline"}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[#075B20] text-xs font-bold shadow-sm">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnline ? "bg-[#129E42]" : "bg-gray-400"
                  }`}
                />
                {data?.rider?.riderCode || "RDR"}
              </span>
              <button
                onClick={handleSyncGps}
                disabled={locating}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#087C2C] text-white text-xs font-bold shadow-sm hover:bg-[#075B20] transition"
              >
                <MapPin className="w-3 h-3" />
                {locating ? "Updating GPS..." : "Sync GPS"}
              </button>
            </div>
          </div>
        </section>

        {/* 4 Colorful Stat Cards matching reference */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-2xl p-3 sm:p-3.5 bg-gradient-to-br from-[#F4FBF3] to-[#E2F5E0] border border-[#CFEBD0] shadow-sm">
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-[11px] sm:text-xs font-bold text-[#0F4D21] whitespace-nowrap truncate">
                Today&apos;s Orders
              </div>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/90 text-[#087C2C] flex items-center justify-center shadow-xs shrink-0">
                <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#075B20] mt-1.5">
              {loading ? "–" : data?.stats.todaysOrders ?? 0}
            </div>
          </div>

          <div className="rounded-2xl p-3 sm:p-3.5 bg-gradient-to-br from-[#F1FAF2] to-[#DBF2DD] border border-[#C6E7C9] shadow-sm">
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-[11px] sm:text-xs font-bold text-[#0F4D21] whitespace-nowrap truncate">
                Completed
              </div>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/90 text-[#129E42] flex items-center justify-center shadow-xs shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#075B20] mt-1.5">
              {loading ? "–" : data?.stats.completed ?? 0}
            </div>
          </div>

          <div className="rounded-2xl p-3 sm:p-3.5 bg-gradient-to-br from-[#FFF9EC] to-[#FDECC8] border border-[#F5DAA0] shadow-sm">
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-[11px] sm:text-xs font-bold text-[#7A4B00] whitespace-nowrap truncate">
                On the Way
              </div>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/90 text-[#D97706] flex items-center justify-center shadow-xs shrink-0">
                <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#7A4B00] mt-1.5">
              {loading ? "–" : data?.stats.onTheWay ?? 0}
            </div>
          </div>

          <Link
            href="/rider/earnings"
            className="rounded-2xl p-3 sm:p-3.5 bg-gradient-to-br from-[#EDF9EE] to-[#D4EFD6] border border-[#BBE2BE] shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-[11px] sm:text-xs font-bold text-[#0F4D21] whitespace-nowrap truncate">
                Today&apos;s Earnings
              </div>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/90 text-[#087C2C] flex items-center justify-center shadow-xs shrink-0">
                <IndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#075B20] mt-1.5">
              ₹{loading ? "–" : data?.stats.todaysEarnings ?? 0}
            </div>
          </Link>
        </section>

        {/* Active Orders Section matching reference */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F2418]">Active Orders</h2>
            <Link
              href="/rider/orders"
              className="text-xs font-bold text-[#087C2C] hover:underline flex items-center gap-0.5"
            >
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-gray-500 border border-[#DCEFD9]">
              Loading active deliveries...
            </div>
          ) : !data?.activeOrders?.length ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-[#DCEFD9] space-y-2">
              <Package className="w-8 h-8 text-[#087C2C] mx-auto opacity-75" />
              <div className="font-bold text-sm text-[#0F2418]">No active deliveries right now</div>
              <p className="text-xs text-gray-500">
                Keep your status Online to receive new vegetable order assignments.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.activeOrders.map((item) => {
                const isPickupStage =
                  item.status === "ASSIGNED" || item.status === "REACHED_PICKUP";
                const itemCount = item.order.items.reduce((acc, i) => acc + i.quantity, 0);
                const addr = parseAddress(item.order.deliveryAddressSnapshot);

                return (
                  <Link
                    key={item.id}
                    href={`/partner/orders/${item.order.orderNumber}`}
                    className="block bg-white rounded-2xl p-4 border border-[#DCEFD9] shadow-sm hover:border-[#087C2C] transition"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-extrabold text-sm text-[#0F2418]">
                          #{item.order.orderNumber}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isPickupStage
                              ? "bg-[#E6F6E8] text-[#087C2C]"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.status.replaceAll("_", " ")}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#087C2C] whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5" />
                        ₹{item.order.total.toFixed(0)} · {item.order.paymentMethod}
                      </span>
                    </div>

                    <div className="pt-3 space-y-2 text-xs">
                      <div className="bg-[#F6FBF5] rounded-xl p-2.5 border border-[#E2F2E1]">
                        <span className="font-extrabold text-[#075B20] uppercase text-[10px]">
                          Pick Up From:
                        </span>{" "}
                        <span className="font-semibold text-[#0F2418]">
                          The Veggies Store, Miyapur Hub
                        </span>
                      </div>
                      <div className="bg-[#FFFDF5] rounded-xl p-2.5 border border-[#F5DAA0]/60">
                        <span className="font-extrabold text-amber-800 uppercase text-[10px]">
                          Deliver To:
                        </span>{" "}
                        <span className="font-bold text-[#0F2418]">
                          {item.order.user.name} (+91 {item.order.user.mobile})
                        </span>
                        <div className="text-gray-600 mt-0.5 truncate">{addr}</div>
                      </div>
                      <div className="flex items-center justify-between pt-0.5 text-gray-600">
                        <span className="truncate">
                          <b>{itemCount} items:</b>{" "}
                          {item.order.items
                            .slice(0, 2)
                            .map((i) => `${i.quantity}× ${i.productName}`)
                            .join(", ")}
                          {item.order.items.length > 2 ? "..." : ""}
                        </span>
                        <span className="font-bold text-[#087C2C] flex items-center shrink-0">
                          Open <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Map Preview Card matching reference */}
        <section className="bg-white rounded-3xl border border-[#DCEFD9] shadow-sm overflow-hidden">
          <div className="p-4 flex items-center justify-between border-b border-gray-100">
            <div>
              <h3 className="font-extrabold text-sm text-[#0F2418]">Live Delivery Route</h3>
              <p className="text-xs text-gray-500">
                {data?.rider?.currentLat && data?.rider?.currentLng
                  ? `GPS: ${data.rider.currentLat.toFixed(4)}, ${data.rider.currentLng.toFixed(4)}`
                  : "Tap Sync GPS or Open Map for turn-by-turn navigation"}
              </p>
            </div>
            <Link
              href="/rider/map"
              className="px-3 py-1.5 rounded-xl bg-[#EAF7E9] text-[#075B20] text-xs font-bold hover:bg-[#D6EED5] transition"
            >
              Full Map
            </Link>
          </div>
          {data?.rider?.currentLat && data?.rider?.currentLng ? (
            <MapboxRiderMap
              lat={data.rider.currentLat}
              lng={data.rider.currentLng}
              heightClass="h-44"
            />
          ) : (
            <div className="relative h-40 bg-gradient-to-br from-[#E4F4E3] via-[#F2FAF1] to-[#D9EED8] flex items-center justify-center p-4">
              <div className="text-center space-y-2">
                <div className="w-11 h-11 mx-auto rounded-full bg-[#087C2C] text-white flex items-center justify-center shadow-md">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-[#075B20]">
                  {primaryOrder
                    ? `Next Drop: #${primaryOrder.order.orderNumber} — ${primaryOrder.order.user.name}`
                    : "Ready for Next Route"}
                </div>
                <Link
                  href="/partner/map"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-[#075B20] text-xs font-bold shadow-sm border border-[#CBE7CA] hover:bg-[#EAF7E9]"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Open Interactive Map
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 3 Quick Action Buttons matching reference */}
        <section className="grid grid-cols-3 gap-2">
          <button
            onClick={() => {
              if (!primaryOrder) {
                showToast("No active order to scan right now", "error");
                return;
              }
              setQrInput(primaryOrder.pickupCode || "");
              setQrModalOpen(true);
            }}
            className="flex items-center justify-center gap-1 py-3 px-1.5 rounded-2xl bg-[#087C2C] text-white font-bold text-[11px] sm:text-xs shadow-sm hover:bg-[#075B20] transition whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span>Scan QR</span>
          </button>

          <a
            href={
              primaryOrder
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    parseAddress(primaryOrder.order.deliveryAddressSnapshot)
                  )}`
                : "/rider/map"
            }
            target={primaryOrder ? "_blank" : undefined}
            rel={primaryOrder ? "noopener noreferrer" : undefined}
            className="flex items-center justify-center gap-1 py-3 px-1.5 rounded-2xl bg-[#129E42] text-white font-bold text-[11px] sm:text-xs shadow-sm hover:bg-[#087C2C] transition whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5 shrink-0" />
            <span>Navigate</span>
          </a>

          <a
            href={primaryOrder ? `tel:${primaryOrder.order.user.mobile}` : "#"}
            onClick={(e) => {
              if (!primaryOrder) {
                e.preventDefault();
                showToast("No active customer to call", "error");
              }
            }}
            className="flex items-center justify-center gap-1 py-3 px-1.5 rounded-2xl bg-[#075B20] text-white font-bold text-[11px] sm:text-xs shadow-sm hover:bg-[#054417] transition whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>Call User</span>
          </a>
        </section>
      </div>

      {/* Quick QR Verification Modal */}
      {qrModalOpen && primaryOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#0F2418]">
                Verify Pickup QR — #{primaryOrder.order.orderNumber}
              </h3>
              <button
                onClick={() => setQrModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">
              Enter or scan the hub pickup code to confirm crate pickup. Expected code:{" "}
              <span className="font-bold text-[#075B20]">{primaryOrder.pickupCode}</span>
            </p>
            <form onSubmit={handleQuickQrSubmit} className="space-y-3">
              <input
                required
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Enter QR / Pickup Code"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-bold uppercase focus:border-[#087C2C] outline-none"
              />
              <button
                type="submit"
                disabled={verifyingQr}
                className="w-full py-3 rounded-xl bg-[#087C2C] text-white font-bold text-sm hover:bg-[#075B20] disabled:opacity-60"
              >
                {verifyingQr ? "Verifying..." : "Confirm Pickup"}
              </button>
            </form>
          </div>
        </div>
      )}
    </RiderShell>
  );
}
