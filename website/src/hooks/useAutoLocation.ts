"use client";

import { useState, useEffect, useCallback } from "react";

export interface UserLocation {
  address: string;
  city: string;
  pincode: string;
  lat: number;
  lng: number;
}

export function useAutoLocation() {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const detectLocation = useCallback(() => {
    setLoading(true);
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const addr = data.address || {};
          const formatted: UserLocation = {
            address: data.display_name || "Current Location",
            city: addr.city || addr.town || addr.suburb || "Hyderabad",
            pincode: addr.postcode || "",
            lat: latitude,
            lng: longitude,
          };
          setLocation(formatted);
          localStorage.setItem("veggies_user_location", JSON.stringify(formatted));
        } catch (err) {
          console.error("Reverse geocoding failed:", err);
        } finally {
          setLoading(false);
        }
      },
      () => setLoading(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("veggies_user_location");
    if (saved) {
      try {
        setLocation(JSON.parse(saved));
        setLoading(false);
        return;
      } catch {
        // ignore invalid json
      }
    }
    detectLocation();
  }, [detectLocation]);

  return { location, loading, detectLocation, setLocation };
}
