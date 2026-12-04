import type { MarketRanking, PricePoint, PriceRecord, PriceStats, RiskLevel } from "@/types";
import { round } from "./utils";

export function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1));
}

function dayIndex(iso: string): number {
  return Math.round(new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime() / 86_400_000);
}

/** Least-squares slope of value against day number (units: value per day). */
export function linearSlope(points: { date: string; value: number }[]): number {
  if (points.length < 2) return 0;
  const xs = points.map((p) => dayIndex(p.date));
  const ys = points.map((p) => p.value);
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

/**
 * Summary statistics for a modal-price series. `volatility` is the standard
 * deviation of day-to-day percentage changes (a standard price-volatility
 * measure), expressed as a fraction.
 */
export function computeStats(points: { date: string; value: number }[]): PriceStats {
  const sorted = [...points].filter((p) => Number.isFinite(p.value) && p.value > 0).sort((a, b) => a.date.localeCompare(b.date));
  const values = sorted.map((p) => p.value);
  if (values.length === 0) {
    return { count: 0, mean: 0, min: 0, max: 0, stdDev: 0, volatility: 0, weeklyTrendPct: 0, changePct: 0, latest: 0 };
  }
  const m = mean(values);
  const returns: number[] = [];
  for (let i = 1; i < values.length; i++) returns.push((values[i] - values[i - 1]) / values[i - 1]);
  const slope = linearSlope(sorted);
  return {
    count: values.length,
    mean: round(m, 2),
    min: Math.min(...values),
    max: Math.max(...values),
    stdDev: round(stdDev(values), 2),
    volatility: round(stdDev(returns), 4),
    weeklyTrendPct: m === 0 ? 0 : round(((slope * 7) / m) * 100, 2),
    changePct: round(((values[values.length - 1] - values[0]) / values[0]) * 100, 2),
    latest: values[values.length - 1],
  };
}

export function statsFromHistory(points: PricePoint[]): PriceStats {
  return computeStats(points.map((p) => ({ date: p.date, value: p.modalPrice })));
}

/** Latest price per market (averaging varieties on the same latest date), ranked by modal price. */
export function rankMarkets(records: PriceRecord[]): MarketRanking[] {
  const byMarket = new Map<string, PriceRecord[]>();
  for (const r of records) {
    const key = `${r.state}|${r.district}|${r.market}`;
    const list = byMarket.get(key) ?? [];
    list.push(r);
    byMarket.set(key, list);
  }

  const rows = [...byMarket.values()].map((list) => {
    const latestDate = list.reduce((d, r) => (r.arrivalDate > d ? r.arrivalDate : d), "");
    const latest = list.filter((r) => r.arrivalDate === latestDate);
    return {
      market: latest[0].market,
      district: latest[0].district,
      state: latest[0].state,
      modalPrice: round(mean(latest.map((r) => r.modalPrice)), 0),
      minPrice: Math.min(...latest.map((r) => r.minPrice)),
      maxPrice: Math.max(...latest.map((r) => r.maxPrice)),
    };
  });

  const avg = mean(rows.map((r) => r.modalPrice));
  return rows
    .map((r) => ({ ...r, premiumPct: avg ? round(((r.modalPrice - avg) / avg) * 100, 1) : 0 }))
    .sort((a, b) => b.modalPrice - a.modalPrice);
}

/** Coefficient of variation of modal prices across markets (price dispersion). */
export function marketDispersion(rankings: MarketRanking[]): number {
  const prices = rankings.map((r) => r.modalPrice);
  const m = mean(prices);
  return m ? round(stdDev(prices) / m, 4) : 0;
}

export function trendDirection(weeklyTrendPct: number): "rising" | "falling" | "stable" {
  if (weeklyTrendPct > 1.5) return "rising";
  if (weeklyTrendPct < -1.5) return "falling";
  return "stable";
}

/** Map daily-return volatility (fraction) to a qualitative level. */
export function volatilityLevel(volatility: number): RiskLevel {
  if (volatility < 0.015) return "Low";
  if (volatility < 0.03) return "Moderate";
  if (volatility < 0.05) return "High";
  return "Severe";
}
