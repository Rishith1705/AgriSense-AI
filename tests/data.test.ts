import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoHistory, demoRecords, demoWeather } from "@/lib/demo-data";
import { aiInsightSchema, buildGeminiPrompt, ruleBasedInsight } from "@/lib/insight-engine";
import { toCsv } from "@/lib/csv";
import { getHistory, getPrices, normalizeRecord, parseArrivalDate } from "@/services/market";

const KEYS = ["DATA_GOV_IN_API_KEY", "GEMINI_API_KEY", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_SUPABASE_URL", "OSRM_BASE_URL"];

beforeEach(() => {
  for (const k of KEYS) vi.stubEnv(k, "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("data.gov.in record normalisation", () => {
  it("parses dd/mm/yyyy dates", () => {
    expect(parseArrivalDate("04/12/2026")).toBe("2026-12-04");
    expect(parseArrivalDate("4/2/2026")).toBe("2026-02-04");
    expect(parseArrivalDate("2026-12-04T00:00:00")).toBe("2026-12-04");
    expect(parseArrivalDate("yesterday")).toBeNull();
  });

  it("normalises snake_case records", () => {
    const r = normalizeRecord({
      state: "Maharashtra",
      district: "Nashik",
      market: "Lasalgaon",
      commodity: "Onion",
      variety: "Red",
      grade: "FAQ",
      arrival_date: "04/12/2026",
      min_price: "1500",
      max_price: "2,300",
      modal_price: 2000,
    });
    expect(r).toMatchObject({ market: "Lasalgaon", arrivalDate: "2026-12-04", minPrice: 1500, maxPrice: 2300, modalPrice: 2000 });
  });

  it("normalises XML-escaped title-case records", () => {
    const r = normalizeRecord({
      State: "Punjab",
      District: "Ludhiana",
      Market: "Khanna",
      Commodity: "Wheat",
      Variety: "Other",
      Grade: "FAQ",
      Arrival_Date: "01/12/2026",
      Min_x0020_Price: "2400",
      Max_x0020_Price: "2500",
      Modal_x0020_Price: "2450",
    });
    expect(r).toMatchObject({ state: "Punjab", market: "Khanna", modalPrice: 2450, arrivalDate: "2026-12-01" });
  });

  it("rejects records without a usable price or date", () => {
    expect(normalizeRecord({ market: "X", commodity: "Onion", arrival_date: "04/12/2026", modal_price: "0" })).toBeNull();
    expect(normalizeRecord({ market: "X", commodity: "Onion", arrival_date: "bad", modal_price: "10" })).toBeNull();
  });
});

describe("demo mode", () => {
  it("generates deterministic, positive demo prices", () => {
    const a = demoHistory("Onion", "lasalgaon", 30, "2026-12-04");
    const b = demoHistory("Onion", "lasalgaon", 30, "2026-12-04");
    expect(a).toEqual(b);
    expect(a).toHaveLength(30);
    expect(a.every((p) => p.minPrice > 0 && p.minPrice <= p.modalPrice && p.modalPrice <= p.maxPrice)).toBe(true);
    expect(demoRecords("Onion", "2026-12-04").length).toBeGreaterThanOrEqual(8);
  });

  it("serves labelled demo prices when no API key is configured", async () => {
    const res = await getPrices({ commodity: "onion", state: "Maharashtra" });
    expect(res.source).toBe("demo");
    expect(res.notice).toMatch(/NOT live or real market prices/);
    expect(res.records.length).toBeGreaterThan(0);
    expect(res.records.every((r) => r.state === "Maharashtra" && r.commodity === "Onion")).toBe(true);
  });

  it("falls back to labelled demo data when the live API fails", async () => {
    vi.stubEnv("DATA_GOV_IN_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const res = await getPrices({ commodity: "Wheat" });
    expect(res.source).toBe("demo");
    expect(res.notice).toMatch(/temporarily unavailable/);
  });

  it("uses live data.gov.in records when available", async () => {
    vi.stubEnv("DATA_GOV_IN_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          records: [
            { state: "Punjab", district: "Ludhiana", market: "Khanna", commodity: "Wheat", variety: "Other", grade: "FAQ", arrival_date: "04/12/2026", min_price: "2400", max_price: "2500", modal_price: "2450" },
            { state: "Punjab", district: "Ludhiana", market: "Khanna", commodity: "Maize", variety: "Other", grade: "FAQ", arrival_date: "04/12/2026", min_price: "2000", max_price: "2100", modal_price: "2050" },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await getPrices({ commodity: "Wheat" });
    expect(res.source).toBe("data.gov.in");
    expect(res.records).toHaveLength(1); // the Maize row is filtered out locally
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.get("filters[commodity]")).toBe("Wheat");
  });

  it("serves labelled demo history without Supabase", async () => {
    const h = await getHistory("Tomato", { market: "Azadpur", days: 30 });
    expect(h.source).toBe("demo");
    expect(h.points).toHaveLength(30);
    expect(h.notice).toMatch(/Demonstration history/);
  });

  it("labels demo weather", () => {
    const w = demoWeather(20, 74, "2026-12-04");
    expect(w.source).toBe("demo");
    expect(w.days).toHaveLength(14);
    expect(w.days.filter((d) => d.observed)).toHaveLength(7);
  });
});

describe("rule-based insight engine", () => {
  const ctx = {
    commodity: "Onion",
    state: "Maharashtra",
    days: 90,
    stats: { count: 90, mean: 2000, min: 1700, max: 2300, stdDev: 150, volatility: 0.035, weeklyTrendPct: -2.5, changePct: -12, latest: 1800 },
    rankings: [
      { market: "Pune", district: "Pune", state: "Maharashtra", modalPrice: 2100, minPrice: 1900, maxPrice: 2300, premiumPct: 8 },
      { market: "Nashik", district: "Nashik", state: "Maharashtra", modalPrice: 1900, minPrice: 1700, maxPrice: 2000, premiumPct: -2 },
      { market: "Lasalgaon", district: "Nashik", state: "Maharashtra", modalPrice: 1800, minPrice: 1600, maxPrice: 1950, premiumPct: -6 },
    ],
    dispersion: 0.06,
    priceSource: "demo" as const,
    historySource: "demo" as const,
  };

  it("produces a schema-valid insight that reflects the data", () => {
    const insight = ruleBasedInsight(ctx);
    expect(aiInsightSchema.safeParse(insight).success).toBe(true);
    expect(insight.trend.direction).toBe("falling");
    expect(insight.volatility.level).toBe("High");
    expect(insight.bestMarkets[0].market).toMatch(/Pune/);
    expect(insight.summary).toMatch(/demonstration data/);
  });

  it("instructs Gemini to disclose demo data", () => {
    const prompt = buildGeminiPrompt(ctx);
    expect(prompt).toMatch(/synthetic demonstration data/);
    expect(prompt).toContain('"trendDirection":"falling"');
  });
});

describe("csv", () => {
  it("escapes quotes, commas and formula-like cells", () => {
    const csv = toCsv(["a", "b"], [["x,y", 'say "hi"'], ["=SUM(A1)", 5]]);
    expect(csv).toBe('a,b\r\n"x,y","say ""hi"""\r\n\'=SUM(A1),5\r\n');
  });
});
