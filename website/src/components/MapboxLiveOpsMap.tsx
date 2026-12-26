"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin, RefreshCw, Truck, UserCheck } from "lucide-react";

interface LiveLocationItem {
  userId: string;
  name: string;
  mobile?: string | null;
  category: "ADMIN" | "STAFF" | "B2B" | "B2C" | "RIDER";
  lat: number;
  lng: number;
  address?: string | null;
  city?: string | null;
  isOnline?: boolean;
  permissionGranted: boolean;
  activeOrderId?: string | null;
  activeOrderNumber?: string | null;
  deliveryStatus?: string | null;
  updatedAt: string;
}

interface LiveOrderItem {
  id: string;
  orderNumber: string;
  buyerAccountType: string;
  status: string;
  totalAmount: number;
  addressSnapshot: string;
  placementLat?: number | null;
  placementLng?: number | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  assignedDriverName?: string | null;
  createdAt: string;
  user?: { name: string; mobile: string };
}

const CATEGORY_COLORS: Record<string, string> = {
  ADMIN: "#7C3AED",
  STAFF: "#2563EB",
  B2B: "#E78A2D",
  B2C: "#478D19",
  RIDER: "#DC2626",
  ORDER: "#0EA5E9",
};

export function MapboxLiveOpsMap({
  initialFilter = "ALL",
}: {
  initialFilter?: "ALL" | "ADMIN" | "STAFF" | "B2B" | "B2C" | "RIDER" | "ORDER";
}) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  const [filter, setFilter] = useState(initialFilter);
  const [locations, setLocations] = useState<LiveLocationItem[]>([]);
  const [activeOrders, setActiveOrders] = useState<LiveOrderItem[]>([]);
  const [selectedLoc, setSelectedLoc] = useState<LiveLocationItem | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<LiveOrderItem | null>(null);
  const [loading, setLoading] = useState(true);

  const loadLocations = useCallback(async () => {
    try {
      const res = await fetch("/api/locations", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setLocations(data.locations || []);
        setActiveOrders(data.activeOrders || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocations();
    const timer = setInterval(() => {
      void loadLocations();
    }, 5000);
    return () => clearInterval(timer);
  }, [loadLocations]);

  useEffect(() => {
    if (!token || !mapContainerRef.current) return;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [78.4867, 17.385],
      zoom: 11,
    });
    map.addControl(new mapboxgl.NavigationControl(), "top-right");
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const visibleLocs =
      filter === "ALL"
        ? locations
        : filter === "ORDER"
          ? []
          : locations.filter((l) => l.category === filter);

    for (const loc of visibleLocs) {
      const marker = new mapboxgl.Marker({ color: CATEGORY_COLORS[loc.category] || "#478D19" })
        .setLngLat([loc.lng, loc.lat])
        .addTo(map);
      marker.getElement().style.cursor = "pointer";
      marker.getElement().addEventListener("click", () => {
        setSelectedOrder(null);
        setSelectedLoc(loc);
      });
      markersRef.current.push(marker);
    }

    if (filter === "ALL" || filter === "ORDER") {
      for (const ord of activeOrders) {
        const lat = ord.deliveryLat ?? ord.placementLat;
        const lng = ord.deliveryLng ?? ord.placementLng;
        if (typeof lat !== "number" || typeof lng !== "number") continue;
        const marker = new mapboxgl.Marker({ color: CATEGORY_COLORS.ORDER })
          .setLngLat([lng, lat])
          .addTo(map);
        marker.getElement().style.cursor = "pointer";
        marker.getElement().addEventListener("click", () => {
          setSelectedLoc(null);
          setSelectedOrder(ord);
        });
        markersRef.current.push(marker);
      }
    }
  }, [locations, activeOrders, filter]);

  const filterButtons: Array<{ id: typeof filter; label: string }> = [
    { id: "ALL", label: "All Locations" },
    { id: "RIDER", label: "Delivery Partners" },
    { id: "ORDER", label: "Active Orders" },
    { id: "B2B", label: "B2B Hotels" },
    { id: "B2C", label: "B2C Customers" },
    { id: "STAFF", label: "Staff" },
    { id: "ADMIN", label: "Admins" },
  ];

  const visibleList =
    filter === "ALL"
      ? locations
      : filter === "ORDER"
        ? []
        : locations.filter((l) => l.category === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                filter === btn.id
                  ? "bg-[#478D19] text-white"
                  : "bg-[#EFF8E5] text-[#28630E] hover:bg-[#E1F3CE]"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void loadLocations()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#DCE8CF] text-xs font-bold text-[#1B2418] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Live Sync (5s)
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-gray-600">
        {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
          <span key={cat} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            {cat}
          </span>
        ))}
      </div>

      {/* Map Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl overflow-hidden border border-[#DCE8CF] bg-white">
          {token ? (
            <div ref={mapContainerRef} className="w-full h-96" />
          ) : (
            <div className="h-96 flex flex-col items-center justify-center p-6 text-center bg-[#FAFCF7]">
              <MapPin className="w-8 h-8 text-[#478D19] mb-2" />
              <p className="font-bold text-sm text-[#1B2418]">Mapbox Live Map Ready</p>
              <p className="text-xs text-gray-500 mt-1 max-w-md">
                Set <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> in Vercel &amp; <code>.env</code> to render interactive Mapbox maps. Live coordinates below are updating in real time.
              </p>
            </div>
          )}
        </div>

        {/* Selected Marker Details or Live Feed */}
        <div className="rounded-2xl border border-[#DCE8CF] bg-white p-4 space-y-3 max-h-96 overflow-y-auto">
          {selectedLoc ? (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] font-bold">
                  {selectedLoc.category}
                </span>
                <span className="text-[11px] text-gray-500">
                  {new Date(selectedLoc.updatedAt).toLocaleTimeString("en-IN")}
                </span>
              </div>
              <h4 className="font-extrabold text-sm text-[#1B2418]">{selectedLoc.name}</h4>
              {selectedLoc.mobile && <p>Mobile: {selectedLoc.mobile}</p>}
              <p className="text-gray-600">{selectedLoc.address || "Live GPS"}</p>
              {selectedLoc.activeOrderNumber && (
                <p className="font-bold text-[#478D19]">
                  Active Order: #{selectedLoc.activeOrderNumber} ({selectedLoc.deliveryStatus})
                </p>
              )}
              <p className="font-mono text-[11px] text-gray-500">
                GPS: {selectedLoc.lat.toFixed(5)}, {selectedLoc.lng.toFixed(5)}
              </p>
              <a
                href={`https://maps.google.com/?q=${selectedLoc.lat},${selectedLoc.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block px-3 py-1.5 rounded-xl bg-[#478D19] text-white font-bold"
              >
                Open in Maps
              </a>
            </div>
          ) : selectedOrder ? (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold">
                  ORDER · {selectedOrder.buyerAccountType}
                </span>
                <span className="font-bold text-[#478D19]">{selectedOrder.status}</span>
              </div>
              <h4 className="font-extrabold text-sm text-[#1B2418]">
                #{selectedOrder.orderNumber}
              </h4>
              <p>Customer: {selectedOrder.user?.name || "Customer"}</p>
              <p>Amount: ₹{selectedOrder.totalAmount}</p>
              {selectedOrder.assignedDriverName && (
                <p>Partner: {selectedOrder.assignedDriverName}</p>
              )}
              {selectedOrder.placementLat && selectedOrder.placementLng && (
                <p className="text-[11px] text-gray-500">
                  Placed From: {selectedOrder.placementLat.toFixed(4)}, {selectedOrder.placementLng.toFixed(4)}
                </p>
              )}
              {selectedOrder.deliveryLat && selectedOrder.deliveryLng && (
                <p className="text-[11px] text-[#28630E]">
                  Delivery Pin: {selectedOrder.deliveryLat.toFixed(4)}, {selectedOrder.deliveryLng.toFixed(4)}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#1B2418] flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#478D19]" />
                Live Feed ({visibleList.length} locations · {activeOrders.length} active orders)
              </h4>
              {visibleList.map((l) => (
                <button
                  key={l.userId}
                  type="button"
                  onClick={() => setSelectedLoc(l)}
                  className="w-full text-left p-2.5 rounded-xl bg-[#FAFCF7] border border-[#E5EEDB] hover:border-[#478D19] text-xs space-y-0.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1B2418]">{l.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#DCE8CF]">
                      {l.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 truncate">{l.address || l.city}</p>
                  <p className="text-[10px] text-gray-400">
                    Updated {new Date(l.updatedAt).toLocaleTimeString("en-IN")}
                  </p>
                </button>
              ))}
              {visibleList.length === 0 && (
                <p className="text-xs text-gray-400 py-4 text-center flex flex-col items-center gap-1">
                  <UserCheck className="w-5 h-5" />
                  No live locations shared yet for this filter.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
