import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as insights } from "@/app/api/ai/insights/route";
import { POST as logistics } from "@/app/api/logistics/route";
import { GET as history } from "@/app/api/market/history/route";
import { GET as prices } from "@/app/api/market/prices/route";
import { GET as summary } from "@/app/api/market/summary/route";
import { GET as csv } from "@/app/api/reports/csv/route";
import { POST as saveReport } from "@/app/api/reports/route";
import { POST as combined } from "@/app/api/risk/combined/route";
import { POST as cropRisk } from "@/app/api/risk/crop/route";
import { GET as status } from "@/app/api/status/route";

const KEYS = ["DATA_GOV_IN_API_KEY", "GEMINI_API_KEY", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_SUPABASE_URL", "OSRM_BASE_URL"];
const BASE = "http://localhost:3000";

beforeEach(() => {
  for (const k of KEYS) vi.stubEnv(k, "");
  // Network is unavailable in tests: Open-Meteo calls must fall back to labelled demo weather.
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const post = (path: string, body: unknown) =>
  new Request(`${BASE}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });

const nashik = { id: "nashik", name: "Nashik", state: "Maharashtra", latitude: 19.9975, longitude: 73.7898 };
const azadpur = { id: "azadpur", name: "Azadpur", state: "NCT of Delhi", latitude: 28.7106, longitude: 77.1767 };

describe("GET /api/status", () => {
  it("reports demo mode and exposes only booleans", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret-value");
    const res = await status();
    const body = await res.json();
    expect(body.mode).toBe("demo");
    expect(body.integrations.gemini).toBe(true);
    expect(JSON.stringify(body)).not.toContain("secret-value");
  });
});

describe("market routes", () => {
  it("validates query parameters", async () => {
    const res = await prices(new Request(`${BASE}/api/market/prices`));
    expect(res.status).toBe(400);
    expect((await res.json()).details[0]).toMatch(/commodity/);
  });

  it("returns demo prices", async () => {
    const res = await prices(new Request(`${BASE}/api/market/prices?commodity=Onion`));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.source).toBe("demo");
    expect(body.records.length).toBeGreaterThan(0);
  });

  it("returns history with bounded days", async () => {
    expect((await history(new Request(`${BASE}/api/market/history?commodity=Onion&days=2`))).status).toBe(400);
    const res = await history(new Request(`${BASE}/api/market/history?commodity=Onion&days=30`));
    expect((await res.json()).points).toHaveLength(30);
  });

  it("summarises a watchlist", async () => {
    const res = await summary(new Request(`${BASE}/api/market/summary?commodities=Onion,Wheat`));
    const body = await res.json();
    expect(body.summaries).toHaveLength(2);
    expect(body.priceSource).toBe("demo");
    expect(body.summaries[0].trend.length).toBe(30);
  });
});

describe("POST /api/ai/insights", () => {
  it("uses the rule-based engine without a Gemini key", async () => {
    const res = await insights(post("/api/ai/insights", { commodity: "Onion", days: 90 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.engine).toBe("rule-based");
    expect(body.insight.recommendations.length).toBeGreaterThan(0);
  });

  it("falls back to rule-based when Gemini fails", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const res = await insights(post("/api/ai/insights", { commodity: "Wheat" }));
    const body = await res.json();
    expect(body.engine).toBe("rule-based");
    expect(body.notice).toMatch(/Gemini was unavailable/);
  });

  it("uses a valid Gemini response", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const insight = {
      summary: "Onion prices are stable this period.",
      trend: { direction: "stable", explanation: "Flat." },
      volatility: { level: "Low", explanation: "Calm." },
      bestMarkets: [{ market: "Pune", reason: "Highest price" }],
      recommendations: ["Sell gradually."],
      risks: [{ title: "None", explanation: "Calm market." }],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(insight) }] } }] }), { status: 200 })),
    );
    const body = await (await insights(post("/api/ai/insights", { commodity: "Onion" }))).json();
    expect(body.engine).toBe("gemini");
    expect(body.insight.summary).toBe(insight.summary);
  });

  it("rejects invalid JSON", async () => {
    expect((await insights(post("/api/ai/insights", "{oops"))).status).toBe(400);
  });
});

describe("risk routes", () => {
  it("assesses crop risk with labelled fallback weather", async () => {
    const res = await cropRisk(post("/api/risk/crop", { cropId: "onion", location: nashik }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.weather.source).toBe("demo");
    expect(body.score).toBeGreaterThanOrEqual(0);
    expect(body.factors).toHaveLength(6);
  });

  it("rejects unknown crops", async () => {
    expect((await cropRisk(post("/api/risk/crop", { cropId: "unicorn", location: nashik }))).status).toBe(422);
  });

  it("computes a combined risk score", async () => {
    const res = await combined(post("/api/risk/combined", { commodity: "Onion", cropId: "onion", location: nashik, quantityQuintals: 40 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.score).toBeGreaterThanOrEqual(0);
    expect(body.score).toBeLessThanOrEqual(100);
    expect(["Low", "Moderate", "High", "Severe"]).toContain(body.level);
    expect(body.savedId).toBeNull();
  });
});

describe("POST /api/logistics", () => {
  it("calculates costs with an estimated route", async () => {
    const res = await logistics(
      post("/api/logistics", { source: nashik, destination: azadpur, commodity: "Onion", quantityQuintals: 90, vehicleId: "medium", destinationPrice: 2200, localPrice: 1900 }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.distanceSource).toBe("estimate");
    expect(body.distanceKm).toBeGreaterThan(1300);
    expect(body.route).toHaveLength(2);
    expect(body.risk.factors).toHaveLength(3);
  });

  it("validates input", async () => {
    const res = await logistics(post("/api/logistics", { source: nashik, destination: nashik, commodity: "Onion", quantityQuintals: -1, vehicleId: "rocket", destinationPrice: 0 }));
    expect(res.status).toBe(422);
    const { details } = await res.json();
    expect(details.join(" ")).toMatch(/quantityQuintals/);
    expect(details.join(" ")).toMatch(/vehicleId/);
  });
});

describe("reports", () => {
  it("returns a labelled CSV download", async () => {
    const res = await csv(new Request(`${BASE}/api/reports/csv?type=comparison&commodity=Onion`));
    expect(res.headers.get("content-type")).toMatch(/text\/csv/);
    expect(res.headers.get("content-disposition")).toMatch(/attachment; filename="agrisense-comparison-onion-/);
    const text = await res.text();
    expect(text).toContain("DEMONSTRATION DATA");
    expect(text).toContain("Rank,Market,District,State");
  });

  it("requires Supabase to save reports", async () => {
    const res = await saveReport(post("/api/reports", { title: "x", reportType: "prices", params: {}, rowCount: 1 }));
    expect(res.status).toBe(503);
  });
});
