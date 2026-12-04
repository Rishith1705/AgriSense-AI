"use client";

import "leaflet/dist/leaflet.css";
import { latLngBounds } from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";

export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  detail?: string;
  color?: string;
}

function FitBounds({ points, route }: { points: MapPoint[]; route?: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    const coords: [number, number][] = [...points.map((p) => [p.latitude, p.longitude] as [number, number]), ...(route ?? [])];
    if (coords.length === 0) return;
    if (coords.length === 1) {
      map.setView(coords[0], 9);
    } else {
      map.fitBounds(latLngBounds(coords), { padding: [36, 36], maxZoom: 11 });
    }
  }, [map, points, route]);
  return null;
}

/** OpenStreetMap map with circle markers and an optional route polyline. Client-only. */
export default function LeafletMap({ points, route, height = 360 }: { points: MapPoint[]; route?: [number, number][]; height?: number }) {
  const center: [number, number] = points[0] ? [points[0].latitude, points[0].longitude] : [22.5, 79];
  return (
    <div className="overflow-hidden rounded-lg border" style={{ height }}>
      <MapContainer center={center} zoom={5} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {route && route.length > 1 && <Polyline positions={route} pathOptions={{ color: "#15803d", weight: 4, opacity: 0.85, dashArray: route.length === 2 ? "8 8" : undefined }} />}
        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.latitude, p.longitude]}
            radius={9}
            pathOptions={{ color: "#ffffff", weight: 2, fillColor: p.color ?? "#16a34a", fillOpacity: 1 }}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              {p.label}
            </Tooltip>
            {p.detail && (
              <Popup>
                <strong>{p.label}</strong>
                <br />
                {p.detail}
              </Popup>
            )}
          </CircleMarker>
        ))}
        <FitBounds points={points} route={route} />
      </MapContainer>
    </div>
  );
}
