"use client";

import React, { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

interface MapboxRiderMapProps {
  lat: number;
  lng: number;
  heightClass?: string;
}

const HUB_COORDS: [number, number] = [78.3996, 17.4948]; // Miyapur Hub, Hyderabad

export default function MapboxRiderMap({
  lat,
  lng,
  heightClass = "h-72",
}: MapboxRiderMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  useEffect(() => {
    if (!token || !containerRef.current) return;

    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [lng, lat],
      zoom: 13,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    // Hub marker
    new mapboxgl.Marker({ color: "#E78A2D" })
      .setLngLat(HUB_COORDS)
      .setPopup(new mapboxgl.Popup().setText("The Veggies Central Hub (Pickup)"))
      .addTo(map);

    // Driver Live GPS marker
    new mapboxgl.Marker({ color: "#087C2C" })
      .setLngLat([lng, lat])
      .setPopup(new mapboxgl.Popup().setText("Your Live Location"))
      .addTo(map);

    return () => {
      map.remove();
    };
  }, [lat, lng, token]);

  if (!token) {
    return (
      <div className={`w-full ${heightClass} bg-[#EAF7E9]`}>
        <iframe
          title="Driver Live Location"
          className="w-full h-full border-0"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.015},${lat - 0.015},${lng + 0.015},${lat + 0.015}&layer=mapnik&marker=${lat},${lng}`}
        />
      </div>
    );
  }

  return <div ref={containerRef} className={`w-full ${heightClass}`} />;
}
