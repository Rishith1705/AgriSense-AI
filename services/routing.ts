import "server-only";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { AVG_SPEED_KMH, estimateRoad } from "@/lib/logistics";
import type { DataSource } from "@/types";

export interface RouteResult {
  distanceKm: number;
  durationHours: number;
  source: DataSource;
  geometry: [number, number][];
}

type Point = { latitude: number; longitude: number };

const osrmSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        distance: z.number(),
        duration: z.number(),
        geometry: z.object({ coordinates: z.array(z.tuple([z.number(), z.number()])) }),
      }),
    )
    .optional(),
});

/**
 * Road route via an OSRM-compatible server when OSRM_BASE_URL is set,
 * otherwise (or on failure) a straight-line x road-factor estimate.
 */
export async function getRoute(a: Point, b: Point): Promise<RouteResult> {
  const fallback = (): RouteResult => ({
    ...estimateRoad(a, b),
    source: "estimate",
    geometry: [
      [a.latitude, a.longitude],
      [b.latitude, b.longitude],
    ],
  });

  const base = serverEnv.osrmBaseUrl();
  if (!base) return fallback();

  try {
    const coords = `${a.longitude},${a.latitude};${b.longitude},${b.latitude}`;
    const url = `${base.replace(/\/$/, "")}/route/v1/driving/${coords}?overview=simplified&geometries=geojson`;
    const res = await fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8_000) });
    if (!res.ok) throw new Error(`OSRM responded with HTTP ${res.status}`);
    const parsed = osrmSchema.safeParse(await res.json());
    const route = parsed.success && parsed.data.code === "Ok" ? parsed.data.routes?.[0] : undefined;
    if (!route) throw new Error("OSRM returned no route");
    const distanceKm = route.distance / 1000;
    // OSRM durations assume cars; loaded trucks are slower.
    const durationHours = Math.max((route.duration / 3600) * 1.4, distanceKm / (AVG_SPEED_KMH * 1.25));
    return {
      distanceKm,
      durationHours,
      source: "osrm",
      geometry: route.geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number]),
    };
  } catch (err) {
    console.error("[routing] OSRM failed, using estimate:", err instanceof Error ? err.message : err);
    return fallback();
  }
}
