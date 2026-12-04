import { describe, expect, it } from "vitest";
import { getCrop } from "@/lib/crops";
import { calculateLogistics, estimateRoad, haversineKm } from "@/lib/logistics";
import { buildWeatherAlerts, combineRisk, levelFromScore, logisticsRisk, marketRisk, weatherRisk } from "@/lib/risk";
import type { GeoLocation, PriceStats, WeatherDay } from "@/types";

function days(overrides: Partial<WeatherDay>, n = 14): WeatherDay[] {
  return Array.from({ length: n }, (_, i) => ({
    date: `2026-12-${String(i + 1).padStart(2, "0")}`,
    tempMax: 27,
    tempMin: 15,
    precipitation: 4,
    precipitationProbability: 30,
    windSpeedMax: 12,
    humidityMean: 60,
    et0: 4,
    observed: i < 7,
    ...overrides,
  }));
}

const wheat = getCrop("wheat")!;

describe("levelFromScore", () => {
  it("maps score bands", () => {
    expect(levelFromScore(10)).toBe("Low");
    expect(levelFromScore(40)).toBe("Moderate");
    expect(levelFromScore(60)).toBe("High");
    expect(levelFromScore(90)).toBe("Severe");
  });
});

describe("weatherRisk", () => {
  it("is low in benign conditions", () => {
    const r = weatherRisk(wheat, days({ tempMax: 22, tempMin: 10, precipitation: 5 }));
    expect(r.level).toBe("Low");
    expect(r.recommendations[0]).toMatch(/favourable/i);
  });

  it("flags heat stress", () => {
    const r = weatherRisk(wheat, days({ tempMax: 38 }));
    const heat = r.factors.find((f) => f.key === "heat")!;
    expect(heat.score).toBeGreaterThanOrEqual(90);
    expect(r.score).toBeGreaterThanOrEqual(55);
    expect(r.recommendations.join(" ")).toMatch(/heat stress/i);
  });

  it("flags excess rainfall", () => {
    const r = weatherRisk(wheat, days({ precipitation: 70 }));
    expect(r.factors.find((f) => f.key === "excess_rain")!.score).toBe(100);
    expect(r.recommendations.join(" ")).toMatch(/drainage/i);
  });

  it("summarises rainfall split by observed / forecast", () => {
    const r = weatherRisk(wheat, days({ precipitation: 2 }));
    expect(r.summary.pastRainMm).toBe(14);
    expect(r.summary.forecastRainMm).toBe(14);
  });
});

describe("buildWeatherAlerts", () => {
  it("creates IMD-style alerts only for forecast days", () => {
    const d = days({});
    d[2] = { ...d[2], precipitation: 150 }; // observed: ignored
    d[9] = { ...d[9], precipitation: 80 };
    d[10] = { ...d[10], tempMax: 46 };
    const alerts = buildWeatherAlerts(d);
    expect(alerts.map((a) => a.title)).toEqual(["Heavy rainfall", "Severe heat"]);
  });
});

describe("market & combined risk", () => {
  const stats = (o: Partial<PriceStats>): PriceStats => ({ count: 30, mean: 2000, min: 1800, max: 2200, stdDev: 100, volatility: 0.01, weeklyTrendPct: 0, changePct: 0, latest: 2000, ...o });

  it("rises with volatility and falling prices", () => {
    const calm = marketRisk(stats({}), 0.02);
    const stormy = marketRisk(stats({ volatility: 0.06, weeklyTrendPct: -8 }), 0.15);
    expect(stormy.score).toBeGreaterThan(calm.score);
    expect(stormy.level === "High" || stormy.level === "Severe").toBe(true);
  });

  it("combines with normalised weights", () => {
    const c = (score: number) => ({ score, level: levelFromScore(score), factors: [] });
    expect(combineRisk(c(100), c(0), c(0), { market: 1, weather: 1, logistics: 2 }).score).toBe(25);
    expect(combineRisk(c(50), c(50), c(50)).score).toBe(50);
  });

  it("logistics risk grows with distance, perishability and cost burden", () => {
    const low = logisticsRisk({ distanceKm: 30, durationHours: 1, perishability: 0.05, costShare: 0.01 });
    const high = logisticsRisk({ distanceKm: 1200, durationHours: 30, perishability: 0.9, costShare: 0.3 });
    expect(low.level).toBe("Low");
    expect(high.score).toBeGreaterThan(75);
  });
});

describe("logistics calculations", () => {
  const nashik: GeoLocation = { id: "nashik", name: "Nashik", latitude: 19.9975, longitude: 73.7898 };
  const delhi: GeoLocation = { id: "azadpur", name: "Azadpur", latitude: 28.7106, longitude: 77.1767 };

  it("computes great-circle distance", () => {
    const km = haversineKm(nashik, delhi);
    expect(km).toBeGreaterThan(1000);
    expect(km).toBeLessThan(1050);
    expect(estimateRoad(nashik, delhi).distanceKm).toBeCloseTo(km * 1.3, 0);
  });

  it("computes costs, net value and break-even", () => {
    const r = calculateLogistics(
      {
        source: nashik,
        destination: delhi,
        commodity: "Wheat",
        quantityQuintals: 100,
        vehicleId: "medium",
        destinationPrice: 2500,
        localPrice: 2300,
        loadingCostPerQuintal: 10,
        commissionPct: 2,
        marketFeePct: 1,
        returnTrip: false,
      },
      { distanceKm: 100, durationHours: 2.5, source: "estimate", geometry: [] },
    );
    expect(r.trips).toBe(2); // 100 q in a 90 q truck
    expect(r.costs.transport).toBe(2 * 100 * 42);
    expect(r.costs.loading).toBe(1000);
    expect(r.grossValue).toBe(250000);
    expect(r.costs.commission).toBe(5000);
    expect(r.costs.marketFee).toBe(2500);
    expect(r.netValue).toBe(r.grossValue - r.costs.total);
    expect(r.localNetValue).toBe(Math.round(100 * 2300 * 0.97));
    expect(r.advantage).toBe(r.netValue - r.localNetValue);
    expect(r.breakEvenPrice).toBeGreaterThan(2300);
    expect(r.breakEvenPrice).toBeLessThan(2500);
  });

  it("recommends local sale when transport is not worth it", () => {
    const r = calculateLogistics(
      {
        source: nashik,
        destination: delhi,
        commodity: "Tomato",
        quantityQuintals: 20,
        vehicleId: "pickup",
        destinationPrice: 1700,
        localPrice: 1600,
        loadingCostPerQuintal: 15,
        commissionPct: 2,
        marketFeePct: 1,
        returnTrip: true,
      },
      { distanceKm: 1350, durationHours: 34, source: "estimate", geometry: [] },
    );
    expect(r.advantage).toBeLessThan(0);
    expect(r.recommendation).toMatch(/Selling locally is better/);
  });
});
