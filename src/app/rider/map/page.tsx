"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LocateFixed, MapPin, Navigation, Package, Phone } from "lucide-react";
import RiderShell from "@/components/RiderShell";
import { useApp } from "@/components/AppProvider";

interface ActiveStop {
  id: string;
  status: string;
  order: {
    orderNumber: string;
    total: number;
    deliveryAddressSnapshot: string;
    user: { name: string; mobile: string };
  };
}

export default function RiderMapPage() {
  const { user, showToast, refreshSession } = useApp();
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    user?.riderProfile?.currentLat && user?.riderProfile?.currentLng
      ? { lat: user.riderProfile.currentLat, lng: user.riderProfile.currentLng }
      : null
  );
  const [gpsError, setGpsError] = useState("");
  const [locating, setLocating] = useState(false);
  const [stops, setStops] = useState<ActiveStop[]>([]);

  const loadStops = useCallback(async () => {
    const res = await fetch("/api/rider/orders?filter=ONGOING");
    if (res.ok) {
      const data = await res.json();
      setStops(data.assignments || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadStops();
    }, 0);
    return () => clearTimeout(t);
  }, [loadStops]);

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    setGpsError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        await fetch("/api/rider/dashboard", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentLat: next.lat, currentLng: next.lng }),
        });
        await refreshSession();
        showToast("Live GPS synced with Dispatch");
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setGpsError(
          err.code === 1
            ? "Location permission denied. Enable GPS in browser settings or use Google Maps navigation links below."
            : "Unable to read GPS signal right now. Use Google Maps navigation links below."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const parseAddr = (snap: string) => {
    try {
      const p = JSON.parse(snap);
      return [p.addressLine1, p.area, p.city, p.pincode].filter(Boolean).join(", ");
    } catch {
      return snap;
    }
  };

  return (
    <RiderShell title="Delivery Map">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="bg-white rounded-3xl border border-[#DCEFD9] shadow-sm overflow-hidden">
          <div className="p-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100">
            <div>
              <h1 className="font-extrabold text-base text-[#0F2418]">Live Rider GPS</h1>
              <p className="text-xs text-gray-500">
                {coords
                  ? `Lat ${coords.lat.toFixed(5)}, Lng ${coords.lng.toFixed(5)}`
                  : "Tap Sync My Location to share live GPS with Admin & Customers"}
              </p>
            </div>
            <button
              onClick={handleLocate}
              disabled={locating}
              className="px-4 py-2 rounded-xl bg-[#087C2C] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#075B20] disabled:opacity-60"
            >
              <LocateFixed className="w-4 h-4" />
              {locating ? "Locating..." : "Sync My Location"}
            </button>
          </div>

          {gpsError && (
            <div className="m-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
              {gpsError}
            </div>
          )}

          {coords ? (
            <div className="w-full h-72 bg-[#EAF7E9]">
              <iframe
                title="Rider Live Location"
                className="w-full h-full border-0"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.015},${coords.lat - 0.015},${coords.lng + 0.015},${coords.lat + 0.015}&layer=mapnik&marker=${coords.lat},${coords.lng}`}
              />
            </div>
          ) : (
            <div className="h-56 bg-gradient-to-br from-[#EAF7E9] to-[#D8EED7] flex flex-col items-center justify-center p-6 text-center space-y-2">
              <MapPin className="w-10 h-10 text-[#087C2C]" />
              <div className="font-bold text-sm text-[#075B20]">
                GPS Coordinates Not Yet Synced
              </div>
              <p className="text-xs text-gray-600 max-w-sm">
                Allow browser location access using &ldquo;Sync My Location&rdquo;, or tap Navigate on any delivery stop below to open Google Maps.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-extrabold text-base text-[#0F2418]">
            Active Route Stops ({stops.length})
          </h2>
          {stops.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-[#DCEFD9] text-xs text-gray-500">
              <Package className="w-8 h-8 text-[#087C2C] mx-auto mb-2 opacity-70" />
              No active stops in queue.
            </div>
          ) : (
            stops.map((stop, idx) => {
              const addr = parseAddr(stop.order.deliveryAddressSnapshot);
              return (
                <div
                  key={stop.id}
                  className="bg-white rounded-2xl p-4 border border-[#DCEFD9] shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#087C2C] text-white text-xs font-extrabold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <Link
                        href={`/rider/orders/${stop.order.orderNumber}`}
                        className="font-extrabold text-sm text-[#0F2418] hover:text-[#087C2C]"
                      >
                        #{stop.order.orderNumber} — {stop.order.user.name}
                      </Link>
                    </div>
                    <span className="text-xs font-bold text-[#075B20]">
                      ₹{stop.order.total.toFixed(0)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 flex items-start gap-1.5">
                    <MapPin className="w-4 h-4 text-[#087C2C] shrink-0" />
                    <span>{addr}</span>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 rounded-xl bg-[#087C2C] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Navigate
                    </a>
                    <a
                      href={`tel:${stop.order.user.mobile}`}
                      className="px-4 py-2 rounded-xl bg-[#EAF7E9] text-[#075B20] text-xs font-bold flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </RiderShell>
  );
}
