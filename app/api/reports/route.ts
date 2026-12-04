import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, handle, parseBody } from "@/lib/api";
import { getSupabase, listReports, saveReport } from "@/services/supabase";

export const dynamic = "force-dynamic";

const saveSchema = z.object({
  title: z.string().trim().min(1).max(160),
  reportType: z.enum(["prices", "comparison", "history"]),
  params: z.record(z.string(), z.union([z.string().max(120), z.number()])),
  rowCount: z.number().int().min(0).max(100000),
});

/** GET /api/reports - saved report history (requires Supabase). */
export async function GET() {
  return handle(async () => {
    const enabled = Boolean(getSupabase());
    return NextResponse.json({ enabled, reports: enabled ? await listReports() : [] }, { headers: { "Cache-Control": "no-store" } });
  });
}

/** POST /api/reports - save report metadata to history (requires Supabase). */
export async function POST(req: Request) {
  return handle(async () => {
    if (!getSupabase()) throw new HttpError(503, "Report history requires Supabase to be configured.");
    const body = await parseBody(saveSchema, req);
    const id = await saveReport(body);
    if (!id) throw new HttpError(502, "Could not save the report. Check the Supabase migration has been applied.");
    return NextResponse.json({ id }, { status: 201 });
  });
}
