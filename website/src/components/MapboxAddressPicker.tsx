"use client";

import React, { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Crosshair, Loader2, MapPin, Search } from "lucide-react";

export interface AddressPickerValue {
  label: string;
  fullName: string;
  mobile: string;
  houseNo: string;
  businessName?: string;
  street: string;
  area: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  instructions?: string;
  lat: number | null;
  lng: number | null;
}

interface MapboxSuggestion {
  id: string;
  place_name: string;
  center: [number, number]; // [lng, lat]
  context?: Array<{ id: string; text: string }>;
  text?: string;
}

interface Props {
  value: AddressPickerValue;
  onChange: (next: AddressPickerValue) => void;
  onCurrentLocationDetected?: (coords: { lat: number; lng: number }) => void;
  isB2B?: boolean;
}

const DEFAULT_CENTER: [number, number] = [78.4867, 17.385]; // Hyderabad

export function MapboxAddressPicker({
  value,
  onChange,
  onCurrentLocationDetected,
  isB2B = false,
}: Props) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<MapboxSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(null);

  const activeLng = value.lng ?? DEFAULT_CENTER[0];
  const activeLat = value.lat ?? DEFAULT_CENTER[1];

  useEffect(() => {
    if (!token || !mapContainerRef.current) return;
    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [activeLng, activeLat],
      zoom: value.lat ? 15 : 11,
    });
    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    const marker = new mapboxgl.Marker({ color: "#478D19", draggable: true })
      .setLngLat([activeLng, activeLat])
      .addTo(map);

    marker.on("dragend", () => {
      const lngLat = marker.getLngLat();
      onChange({ ...value, lat: lngLat.lat, lng: lngLat.lng });
      void reverseGeocode(lngLat.lat, lngLat.lng);
    });

    map.on("click", (e) => {
      marker.setLngLat([e.lngLat.lng, e.lngLat.lat]);
      onChange({ ...value, lat: e.lngLat.lat, lng: e.lngLat.lng });
      void reverseGeocode(e.lngLat.lat, e.lngLat.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (mapRef.current && markerRef.current && value.lat && value.lng) {
      markerRef.current.setLngLat([value.lng, value.lat]);
      mapRef.current.flyTo({ center: [value.lng, value.lat], zoom: 15 });
    }
  }, [value.lat, value.lng]);

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      if (token) {
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${encodeURIComponent(token)}&limit=1`
        );
        if (res.ok) {
          const data = await res.json();
          const feat: MapboxSuggestion | undefined = data.features?.[0];
          if (feat) {
            const ctx = feat.context || [];
            const postcode = ctx.find((c) => c.id.startsWith("postcode"))?.text || value.pincode;
            const locality =
              ctx.find((c) => c.id.startsWith("locality") || c.id.startsWith("neighborhood"))
                ?.text || value.area;
            const place = ctx.find((c) => c.id.startsWith("place"))?.text || value.city;
            const region = ctx.find((c) => c.id.startsWith("region"))?.text || value.state;
            onChange({
              ...value,
              street: feat.text || feat.place_name.split(",")[0] || value.street,
              area: locality || value.area,
              city: place || value.city,
              state: region || value.state,
              pincode: postcode || value.pincode,
              lat,
              lng,
            });
            return;
          }
        }
      }
    } catch {
      // ignore network error and keep coordinates
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim() || !token) {
      setSuggestions([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          query
        )}.json?access_token=${encodeURIComponent(token)}&country=in&limit=5`
      );
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.features || []);
      }
    } catch {
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = (s: MapboxSuggestion) => {
    const [lng, lat] = s.center;
    const ctx = s.context || [];
    const postcode = ctx.find((c) => c.id.startsWith("postcode"))?.text || value.pincode;
    const locality =
      ctx.find((c) => c.id.startsWith("locality") || c.id.startsWith("neighborhood"))?.text ||
      value.area;
    const place = ctx.find((c) => c.id.startsWith("place"))?.text || value.city;
    const region = ctx.find((c) => c.id.startsWith("region"))?.text || value.state;

    onChange({
      ...value,
      street: s.text || s.place_name.split(",")[0] || value.street,
      area: locality,
      city: place,
      state: region,
      pincode: postcode,
      lat,
      lng,
    });
    setSearchQuery(s.place_name);
    setSuggestions([]);
  };

  const handleUseCurrentLocation = () => {
    setGeoError("");
    if (!navigator.geolocation) {
      setGeoError("Location is not supported by your browser. Please enter address manually.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentCoords({ lat, lng });
        onCurrentLocationDetected?.({ lat, lng });
        onChange({ ...value, lat, lng });
        await reverseGeocode(lat, lng);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setGeoError(
          err.code === 1
            ? "Location permission denied. Please enter your delivery address manually."
            : "Unable to detect GPS location. Please enter address manually."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3">
      {/* Option 1 & Option 2 Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF8E5] border border-[#CFE8B8] px-3.5 py-2 text-xs font-bold text-[#28630E] hover:bg-[#E1F3CE] cursor-pointer"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Crosshair className="w-3.5 h-3.5" />
          )}
          {locating ? "Detecting GPS..." : "Use My Current Location"}
        </button>
        {currentCoords && (
          <span className="text-[11px] text-[#478D19] font-semibold">
            Current GPS: {currentCoords.lat.toFixed(4)}, {currentCoords.lng.toFixed(4)}
          </span>
        )}
      </div>

      {geoError && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
          {geoError}
        </div>
      )}

      {/* Mapbox Address Autocomplete */}
      <div className="relative">
        <div className="flex items-center gap-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] px-3 py-2">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => void handleSearch(e.target.value)}
            placeholder={
              token
                ? "Search area, hotel, street or landmark (Mapbox)..."
                : "Enter address fields below (Mapbox token optional)"
            }
            className="w-full bg-transparent text-xs outline-none"
          />
          {searching && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#478D19]" />}
        </div>
        {suggestions.length > 0 && (
          <div className="absolute z-30 left-0 right-0 mt-1 rounded-xl border border-[#DCE8CF] bg-white shadow-lg max-h-48 overflow-y-auto">
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSuggestion(s)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#EFF8E5] flex items-start gap-2 border-b border-[#F3FAEB] last:border-0 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#478D19] mt-0.5 shrink-0" />
                <span>{s.place_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Mapbox Map with Draggable Pin */}
      {token ? (
        <div className="rounded-2xl overflow-hidden border border-[#DCE8CF]">
          <div ref={mapContainerRef} className="w-full h-44" />
          <div className="bg-[#FAFCF7] px-3 py-1.5 text-[11px] text-gray-500 flex items-center justify-between">
            <span>Drag pin or tap map to confirm exact delivery location</span>
            {value.lat && value.lng && (
              <span className="font-mono text-[#28630E]">
                {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#FAFCF7] border border-[#DCE8CF] px-3 py-2 text-[11px] text-gray-600">
          Map pin preview activates automatically when `NEXT_PUBLIC_MAPBOX_TOKEN` is configured.
        </div>
      )}

      {/* Full Manual Address Fields */}
      <div className="grid grid-cols-2 gap-2.5">
        <input
          required
          placeholder="Label (Home / Hotel)"
          value={value.label}
          onChange={(e) => onChange({ ...value, label: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="Contact Person Name *"
          value={value.fullName}
          onChange={(e) => onChange({ ...value, fullName: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="10-digit Mobile *"
          value={value.mobile}
          onChange={(e) => onChange({ ...value, mobile: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="House / Building No. *"
          value={value.houseNo}
          onChange={(e) => onChange({ ...value, houseNo: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        {isB2B && (
          <input
            placeholder="Hotel / Business Name"
            value={value.businessName || ""}
            onChange={(e) => onChange({ ...value, businessName: e.target.value })}
            className="col-span-2 px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
          />
        )}
        <input
          required
          placeholder="Street / Road *"
          value={value.street}
          onChange={(e) => onChange({ ...value, street: e.target.value })}
          className="col-span-2 px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="Area / Locality *"
          value={value.area}
          onChange={(e) => onChange({ ...value, area: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          placeholder="Landmark"
          value={value.landmark || ""}
          onChange={(e) => onChange({ ...value, landmark: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="City *"
          value={value.city}
          onChange={(e) => onChange({ ...value, city: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="State *"
          value={value.state}
          onChange={(e) => onChange({ ...value, state: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          required
          placeholder="PIN Code *"
          value={value.pincode}
          onChange={(e) => onChange({ ...value, pincode: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
        <input
          placeholder="Delivery Instructions (Optional)"
          value={value.instructions || ""}
          onChange={(e) => onChange({ ...value, instructions: e.target.value })}
          className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
        />
      </div>
    </div>
  );
}
