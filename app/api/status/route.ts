import { NextResponse } from "next/server";
import { integrationFlags, serverEnv } from "@/lib/env";
import type { IntegrationStatus } from "@/types";

export const dynamic = "force-dynamic";

/** Reports which integrations are configured. Exposes booleans only - never secrets. */
export async function GET() {
  const integrations = integrationFlags();
  const body: IntegrationStatus = {
    mode: integrations.dataGovIn ? "live" : "demo",
    integrations,
    geminiModel: integrations.gemini ? serverEnv.geminiModel() : null,
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
