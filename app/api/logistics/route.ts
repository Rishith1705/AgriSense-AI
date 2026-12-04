import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { getCommodity } from "@/lib/catalog";
import { calculateLogistics } from "@/lib/logistics";
import { logisticsRisk } from "@/lib/risk";
import { logisticsBodySchema } from "@/lib/validation";
import { getRoute } from "@/services/routing";

export const dynamic = "force-dynamic";

/** POST /api/logistics - distance, transport cost and net selling value. */
export async function POST(req: Request) {
  return handle(async () => {
    const input = await parseBody(logisticsBodySchema, req);
    const route = await getRoute(input.source, input.destination);
    const result = calculateLogistics(input, route);
    const risk = logisticsRisk({
      distanceKm: result.distanceKm,
      durationHours: result.durationHours,
      perishability: getCommodity(input.commodity)?.perishability ?? 0.3,
      costShare: result.grossValue > 0 ? result.costs.total / result.grossValue : 0,
    });
    return NextResponse.json({ ...result, risk }, { headers: { "Cache-Control": "no-store" } });
  });
}
