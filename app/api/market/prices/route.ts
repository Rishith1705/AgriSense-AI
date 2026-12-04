import { NextResponse } from "next/server";
import { handle, parseQuery } from "@/lib/api";
import { pricesQuerySchema } from "@/lib/validation";
import { getPrices } from "@/services/market";

export const dynamic = "force-dynamic";

/** GET /api/market/prices?commodity=Onion&state=&district=&market=&limit= */
export async function GET(req: Request) {
  return handle(async () => {
    const q = parseQuery(pricesQuerySchema, req.url);
    const data = await getPrices(q);
    return NextResponse.json(data, { headers: { "Cache-Control": "private, max-age=60" } });
  });
}
