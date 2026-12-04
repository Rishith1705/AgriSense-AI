import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { status: "ok", service: "agrisense-ai", time: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
