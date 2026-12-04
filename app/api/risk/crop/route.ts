import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { cropRiskBodySchema } from "@/lib/validation";
import { assessCropRisk } from "@/services/risk";

export const dynamic = "force-dynamic";

/** POST /api/risk/crop { cropId, location } - weather-driven crop risk. */
export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(cropRiskBodySchema, req);
    const data = await assessCropRisk(body.cropId, body.location);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  });
}
