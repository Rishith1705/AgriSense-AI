import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { combinedRiskBodySchema } from "@/lib/validation";
import { assessCombinedRisk } from "@/services/risk";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** POST /api/risk/combined - market + weather + logistics risk score. */
export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(combinedRiskBodySchema, req);
    const data = await assessCombinedRisk(body);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  });
}
