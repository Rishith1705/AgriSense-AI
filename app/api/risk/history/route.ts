import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { getSupabase, listRiskAssessments } from "@/services/supabase";

export const dynamic = "force-dynamic";

/** GET /api/risk/history - recent saved assessments (requires Supabase). */
export async function GET() {
  return handle(async () => {
    const enabled = Boolean(getSupabase());
    const assessments = enabled ? await listRiskAssessments(20) : [];
    return NextResponse.json({ enabled, assessments }, { headers: { "Cache-Control": "no-store" } });
  });
}
