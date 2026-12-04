import { describe, expect, it } from "vitest";
import { computeStats, marketDispersion, rankMarkets, trendDirection, volatilityLevel } from "@/lib/analytics";
import type { PriceRecord } from "@/types";

const series = (values: number[]) => values.map((value, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, value }));

describe("computeStats", () => {
  it("handles an empty series", () => {
    expect(computeStats([]).count).toBe(0);
  });

  it("computes basic statistics and an upward trend", () => {
    const s = computeStats(series([100, 102, 104, 106, 108, 110, 112, 114]));
    expect(s.count).toBe(8);
    expect(s.min).toBe(100);
    expect(s.max).toBe(114);
    expect(s.latest).toBe(114);
    expect(s.changePct).toBeCloseTo(14, 5);
    expect(s.weeklyTrendPct).toBeGreaterThan(10);
    expect(trendDirection(s.weeklyTrendPct)).toBe("rising");
  });

  it("reports zero volatility and stable trend for flat prices", () => {
    const s = computeStats(series([200, 200, 200, 200, 200]));
    expect(s.volatility).toBe(0);
    expect(trendDirection(s.weeklyTrendPct)).toBe("stable");
    expect(volatilityLevel(s.volatility)).toBe("Low");
  });

  it("detects a falling trend and high volatility", () => {
    const s = computeStats(series([200, 180, 195, 170, 185, 160, 172, 150]));
    expect(trendDirection(s.weeklyTrendPct)).toBe("falling");
    expect(["High", "Severe"]).toContain(volatilityLevel(s.volatility));
  });

  it("ignores invalid values and sorts by date", () => {
    const s = computeStats([
      { date: "2026-11-03", value: 120 },
      { date: "2026-11-01", value: 100 },
      { date: "2026-11-02", value: Number.NaN },
    ]);
    expect(s.count).toBe(2);
    expect(s.latest).toBe(120);
  });
});

describe("rankMarkets", () => {
  const rec = (market: string, modal: number, date = "2026-12-04", variety = "Other"): PriceRecord => ({
    state: "Maharashtra",
    district: "Nashik",
    market,
    commodity: "Onion",
    variety,
    grade: "FAQ",
    arrivalDate: date,
    minPrice: modal - 100,
    maxPrice: modal + 100,
    modalPrice: modal,
  });

  it("ranks by latest modal price and computes premium", () => {
    const r = rankMarkets([rec("A", 1000), rec("B", 2000), rec("C", 1500)]);
    expect(r.map((x) => x.market)).toEqual(["B", "C", "A"]);
    expect(r[0].premiumPct).toBeCloseTo(33.3, 1);
  });

  it("uses only the latest date per market and averages varieties", () => {
    const r = rankMarkets([rec("A", 500, "2026-12-01"), rec("A", 1000, "2026-12-04", "Red"), rec("A", 1200, "2026-12-04", "White")]);
    expect(r).toHaveLength(1);
    expect(r[0].modalPrice).toBe(1100);
  });

  it("computes dispersion across markets", () => {
    expect(marketDispersion(rankMarkets([rec("A", 1000), rec("B", 1000)]))).toBe(0);
    expect(marketDispersion(rankMarkets([rec("A", 1000), rec("B", 2000)]))).toBeGreaterThan(0.3);
  });
});
