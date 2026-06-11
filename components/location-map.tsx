"use client";

import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";

type LocationMapProps = {
  latitude: number;
  longitude: number;
};

export function LocationMap({ latitude, longitude }: LocationMapProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMap() {
      const L = await import("leaflet");

      if (cancelled || !mapElementRef.current) return;

      if (!mapRef.current) {
        mapRef.current = L.map(mapElementRef.current, {
          center: [latitude, longitude],
          zoom: 13,
          zoomControl: true,
          attributionControl: true,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(mapRef.current);
      }

      const map = mapRef.current;
      map.eachLayer((layer) => {
        if (layer instanceof L.CircleMarker || layer instanceof L.Circle) {
          layer.remove();
        }
      });

      map.setView([latitude, longitude], 13);
      L.circle([latitude, longitude], {
        radius: 180,
        color: "#1769e0",
        fillColor: "#1769e0",
        fillOpacity: 0.14,
        weight: 2,
      }).addTo(map);

      L.circleMarker([latitude, longitude], {
        radius: 8,
        color: "#ffffff",
        fillColor: "#1769e0",
        fillOpacity: 1,
        weight: 3,
      }).addTo(map);

      window.setTimeout(() => map.invalidateSize(), 0);
    }

    void loadMap();

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={mapElementRef} className="h-full min-h-[390px] w-full md:min-h-[300px]" aria-label="Location map" />;
}
