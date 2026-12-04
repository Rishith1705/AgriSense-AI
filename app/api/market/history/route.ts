import { NextResponse } from "next/server";
import { handle, parseQuery } from "@/lib/api";
import { historyQuerySchema } from "@/lib/validation";
import { getHistory } from "@/services/market";

export const dynamic = "force-dynamic";

/** GET /api/market/history?commodity=Onion&state=&market=&days=90 */
export async function GET(req: Request) {
  return handle(async () => {
    const q = parseQuery(historyQuerySchema, req.url);
    const data = await getHistory(q.commodity, { state: q.state, market: q.market, days: q.days });
    return NextResponse.json(data, { headers: { "Cache-Control": "private, max-age=300" } });
  });
}
