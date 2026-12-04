import { NextResponse } from "next/server";
import { handle, parseQuery } from "@/lib/api";
import { buildWeatherAlerts } from "@/lib/risk";
import { coordinatesSchema } from "@/lib/validation";
import { getWeather } from "@/services/weather";

export const dynamic = "force-dynamic";

/** GET /api/weather?lat=20.15&lon=74.23 - observed + forecast weather with alerts. */
export async function GET(req: Request) {
  return handle(async () => {
    const { lat, lon } = parseQuery(coordinatesSchema, req.url);
    const weather = await getWeather(lat, lon);
    return NextResponse.json(
      { ...weather, alerts: buildWeatherAlerts(weather.days) },
      { headers: { "Cache-Control": "private, max-age=600" } },
    );
  });
}
