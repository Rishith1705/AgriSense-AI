import { NextResponse } from "next/server";
import { HttpError, handle, parseQuery } from "@/lib/api";
import { geocodeQuerySchema } from "@/lib/validation";
import { searchPlaces } from "@/services/weather";

export const dynamic = "force-dynamic";

/** GET /api/geocode?q=Nashik - place search within India. */
export async function GET(req: Request) {
  return handle(async () => {
    const { q } = parseQuery(geocodeQuerySchema, req.url);
    try {
      const results = await searchPlaces(q);
      return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=3600" } });
    } catch (err) {
      console.error("[geocode]", err instanceof Error ? err.message : err);
      throw new HttpError(502, "Place search is temporarily unavailable. Choose a listed market instead.");
    }
  });
}
