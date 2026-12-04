"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/misc";
import type { MapPoint } from "./leaflet-map";

export type { MapPoint };

/** Leaflet needs `window`, so the map is loaded on the client only. */
const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-[360px] w-full" aria-label="Loading map" />,
});

export function MapView(props: { points: MapPoint[]; route?: [number, number][]; height?: number }) {
  return <LeafletMap {...props} />;
}
