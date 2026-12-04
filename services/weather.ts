import "server-only";
import { z } from "zod";
import { demoWeather } from "@/lib/demo-data";
import { todayIST } from "@/lib/utils";
import { describeWeatherCode } from "@/lib/weather-codes";
import type { GeoLocation, WeatherData } from "@/types";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";

const nums = z.array(z.number().nullable());

const forecastSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().optional(),
  current: z
    .object({
      time: z.string(),
      temperature_2m: z.number(),
      relative_humidity_2m: z.number(),
      precipitation: z.number(),
      wind_speed_10m: z.number(),
      weather_code: z.number(),
    })
    .optional(),
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: nums,
    temperature_2m_min: nums,
    precipitation_sum: nums,
    precipitation_probability_max: nums.optional(),
    wind_speed_10m_max: nums,
    relative_humidity_2m_mean: nums.optional(),
    et0_fao_evapotranspiration: nums.optional(),
  }),
});

/** 7 observed + 7 forecast days from Open-Meteo (no API key required). */
export async function getWeather(latitude: number, longitude: number): Promise<WeatherData> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", latitude.toFixed(4));
  url.searchParams.set("longitude", longitude.toFixed(4));
  url.searchParams.set("current", "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code");
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean,et0_fao_evapotranspiration",
  );
  url.searchParams.set("past_days", "7");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", "Asia/Kolkata");

  try {
    const res = await fetch(url, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(12_000) });
    if (!res.ok) throw new Error(`Open-Meteo responded with HTTP ${res.status}`);
    const parsed = forecastSchema.safeParse(await res.json());
    if (!parsed.success) throw new Error("Open-Meteo returned an unexpected response");
    const { daily, current } = parsed.data;
    const today = todayIST();

    const days = daily.time
      .map((date, i) => ({
        date,
        tempMax: daily.temperature_2m_max[i],
        tempMin: daily.temperature_2m_min[i],
        precipitation: daily.precipitation_sum[i] ?? 0,
        precipitationProbability: daily.precipitation_probability_max?.[i] ?? null,
        windSpeedMax: daily.wind_speed_10m_max[i] ?? 0,
        humidityMean: daily.relative_humidity_2m_mean?.[i] ?? null,
        et0: daily.et0_fao_evapotranspiration?.[i] ?? null,
        observed: date < today,
      }))
      .filter((d): d is typeof d & { tempMax: number; tempMin: number } => d.tempMax !== null && d.tempMin !== null);

    if (days.length === 0) throw new Error("Open-Meteo returned no daily data");

    return {
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      timezone: parsed.data.timezone ?? "Asia/Kolkata",
      current: current
        ? {
            time: current.time,
            temperature: current.temperature_2m,
            humidity: current.relative_humidity_2m,
            precipitation: current.precipitation,
            windSpeed: current.wind_speed_10m,
            weatherCode: current.weather_code,
            description: describeWeatherCode(current.weather_code),
          }
        : null,
      days,
      source: "open-meteo",
      fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error("[weather] Open-Meteo failed:", err instanceof Error ? err.message : err);
    return demoWeather(latitude, longitude);
  }
}

const geocodeSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        admin2: z.string().optional(),
      }),
    )
    .optional(),
});

/** Place search restricted to India, via Open-Meteo geocoding. */
export async function searchPlaces(query: string): Promise<GeoLocation[]> {
  const url = new URL(GEOCODE_URL);
  url.searchParams.set("name", query);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", "en");
  url.searchParams.set("countryCode", "IN");
  const res = await fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`Geocoding responded with HTTP ${res.status}`);
  const parsed = geocodeSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Geocoding returned an unexpected response");
  return (parsed.data.results ?? []).map((r) => ({
    id: `geo-${r.id}`,
    name: r.name,
    district: r.admin2,
    state: r.admin1,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}
