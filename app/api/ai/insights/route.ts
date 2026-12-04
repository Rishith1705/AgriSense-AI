import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { aiInsightsBodySchema } from "@/lib/validation";
import { generateInsights } from "@/services/insights";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST /api/ai/insights { commodity, state?, days? } */
export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(aiInsightsBodySchema, req);
    const data = await generateInsights(body.commodity, body.state ?? null, body.days);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  });
}
