import { NextResponse } from "next/server";
import { handle, parseQuery } from "@/lib/api";
import { summaryQuerySchema } from "@/lib/validation";
import { getMarketSummary } from "@/services/market";

export const dynamic = "force-dynamic";

/** GET /api/market/summary?commodities=Onion,Tomato&state= */
export async function GET(req: Request) {
  return handle(async () => {
    const q = parseQuery(summaryQuerySchema, req.url);
    const data = await getMarketSummary(q.commodities, q.state);
    return NextResponse.json(data, { headers: { "Cache-Control": "private, max-age=120" } });
  });
}
