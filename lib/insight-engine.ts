import { z } from "zod";
import type { AiInsight, DataSource, MarketRanking, PriceStats } from "@/types";
import { trendDirection, volatilityLevel } from "./analytics";
import { commodityLabel } from "./catalog";

export interface InsightContext {
  commodity: string;
  state: string | null;
  days: number;
  stats: PriceStats;
  rankings: MarketRanking[];
  dispersion: number;
  priceSource: DataSource;
  historySource: DataSource;
}

const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;

/** Deterministic, explainable analysis used when Gemini is unavailable. */
export function ruleBasedInsight(ctx: InsightContext): AiInsight {
  const { stats, rankings } = ctx;
  const name = commodityLabel(ctx.commodity);
  const where = ctx.state ? ` in ${ctx.state}` : " across tracked markets";
  const direction = trendDirection(stats.weeklyTrendPct);
  const volLevel = volatilityLevel(stats.volatility);
  const volPct = (stats.volatility * 100).toFixed(1);
  const top = rankings.slice(0, 3);
  const demo = ctx.priceSource === "demo" || ctx.historySource === "demo";

  const trendText =
    direction === "rising"
      ? `${name} prices have been rising about ${stats.weeklyTrendPct.toFixed(1)}% per week over the last ${ctx.days} days (${stats.changePct >= 0 ? "+" : ""}${stats.changePct.toFixed(1)}% overall).`
      : direction === "falling"
        ? `${name} prices have been falling about ${Math.abs(stats.weeklyTrendPct).toFixed(1)}% per week over the last ${ctx.days} days (${stats.changePct.toFixed(1)}% overall).`
        : `${name} prices have been broadly stable over the last ${ctx.days} days (${stats.changePct >= 0 ? "+" : ""}${stats.changePct.toFixed(1)}% overall).`;

  const volText =
    volLevel === "Low"
      ? `Day-to-day price movement is small (${volPct}% average daily change), so short-term timing matters little.`
      : volLevel === "Moderate"
        ? `Prices move ${volPct}% per day on average — moderate swings; watch for short-term dips before selling.`
        : `Prices swing ${volPct}% per day on average — ${volLevel.toLowerCase()} volatility raises the risk of selling on a bad day.`;

  const recommendations: string[] = [];
  if (direction === "rising") {
    recommendations.push("If storage is available and the produce keeps well, staggering sales over the coming weeks can capture rising prices.");
  } else if (direction === "falling") {
    recommendations.push("With prices trending down, consider selling sooner or locking in a forward price rather than holding stock.");
  } else {
    recommendations.push("Prices are steady: plan sales around logistics and quality grading rather than waiting for a price move.");
  }
  if (top[0] && top[0].premiumPct > 3) {
    recommendations.push(
      `${top[0].market} (${top[0].state}) is ${top[0].premiumPct.toFixed(1)}% above the average modal price — compare transport costs in Logistics before choosing it.`,
    );
  }
  if (volLevel === "High" || volLevel === "Severe") {
    recommendations.push("Split the lot into smaller consignments across several days to average out price swings.");
  }
  if (ctx.dispersion > 0.08) {
    recommendations.push("Prices differ widely between mandis; check several markets before committing to a buyer.");
  }
  recommendations.push("Ensure proper grading and drying/cleaning — better grades command prices closer to the market maximum.");

  const risks: AiInsight["risks"] = [];
  if (direction === "falling") risks.push({ title: "Downward price momentum", explanation: "Holding stock may lead to lower realised prices if the trend continues." });
  if (volLevel !== "Low") risks.push({ title: `${volLevel} volatility`, explanation: `Average daily movement of ${volPct}% means realised prices can differ noticeably from expectations.` });
  if (ctx.dispersion > 0.08) risks.push({ title: "Uneven markets", explanation: `Modal prices vary ${(ctx.dispersion * 100).toFixed(0)}% between markets, so market choice materially affects income.` });
  if (rankings.length < 3) risks.push({ title: "Limited market data", explanation: "Few markets reported prices, so comparisons are less reliable." });
  if (risks.length === 0) risks.push({ title: "No major market risks detected", explanation: "Trend and volatility are within normal ranges for this period." });

  const summary =
    `${trendText} ` +
    (stats.latest ? `The latest average modal price${where} is ${inr(stats.latest)}/quintal. ` : "") +
    (demo ? "Note: this analysis uses demonstration data, so it illustrates the method rather than real market conditions." : "");

  return {
    summary: summary.trim(),
    trend: { direction, explanation: trendText },
    volatility: { level: volLevel, explanation: volText },
    bestMarkets: top.map((m) => ({
      market: `${m.market}, ${m.state}`,
      reason: `Modal ${inr(m.modalPrice)}/q (${m.premiumPct >= 0 ? "+" : ""}${m.premiumPct.toFixed(1)}% vs average; range ${inr(m.minPrice)}–${inr(m.maxPrice)}).`,
    })),
    recommendations,
    risks,
  };
}

const level = z.enum(["Low", "Moderate", "High", "Severe"]);

export const aiInsightSchema = z.object({
  summary: z.string().min(10).max(2000),
  trend: z.object({ direction: z.enum(["rising", "falling", "stable"]), explanation: z.string().max(1000) }),
  volatility: z.object({ level, explanation: z.string().max(1000) }),
  bestMarkets: z.array(z.object({ market: z.string().max(200), reason: z.string().max(500) })).max(5),
  recommendations: z.array(z.string().max(500)).min(1).max(8),
  risks: z.array(z.object({ title: z.string().max(200), explanation: z.string().max(600) })).max(6),
});

export function buildGeminiPrompt(ctx: InsightContext): string {
  const demo = ctx.priceSource === "demo" || ctx.historySource === "demo";
  const payload = {
    commodity: ctx.commodity,
    region: ctx.state ?? "All tracked markets (India)",
    periodDays: ctx.days,
    priceUnit: "INR per quintal",
    statistics: {
      latestAvgModalPrice: ctx.stats.latest,
      meanPrice: ctx.stats.mean,
      minPrice: ctx.stats.min,
      maxPrice: ctx.stats.max,
      changePctOverPeriod: ctx.stats.changePct,
      trendPctPerWeek: ctx.stats.weeklyTrendPct,
      dailyVolatilityPct: Number((ctx.stats.volatility * 100).toFixed(2)),
      volatilityLevel: volatilityLevel(ctx.stats.volatility),
      trendDirection: trendDirection(ctx.stats.weeklyTrendPct),
      crossMarketDispersionPct: Number((ctx.dispersion * 100).toFixed(1)),
    },
    marketsRankedByModalPrice: ctx.rankings.slice(0, 10).map((m) => ({
      market: m.market,
      district: m.district,
      state: m.state,
      modalPrice: m.modalPrice,
      minPrice: m.minPrice,
      maxPrice: m.maxPrice,
      premiumVsAveragePct: m.premiumPct,
    })),
    dataSources: { currentPrices: ctx.priceSource, history: ctx.historySource },
  };

  return [
    "You are an agricultural market analyst advising Indian farmers and traders.",
    "Analyse the market data below and respond ONLY with a JSON object of this exact shape:",
    `{"summary": string, "trend": {"direction": "rising"|"falling"|"stable", "explanation": string}, "volatility": {"level": "Low"|"Moderate"|"High"|"Severe", "explanation": string}, "bestMarkets": [{"market": string, "reason": string}], "recommendations": [string], "risks": [{"title": string, "explanation": string}]}`,
    "Rules:",
    "- Use only the numbers provided. Do not invent prices, markets, dates or news.",
    "- Keep trend.direction and volatility.level consistent with the provided statistics.",
    "- bestMarkets: up to 3 markets from the list, with a short reason citing their price.",
    "- recommendations: 3 to 6 practical, specific actions (timing, market choice, storage, grading, risk management).",
    "- risks: 1 to 4 concise risk explanations.",
    "- Use simple English suitable for farmers. Express prices as ₹/quintal.",
    demo
      ? "- IMPORTANT: the data source is 'demo' (synthetic demonstration data). State clearly in the summary that the analysis is illustrative and not based on real market prices."
      : "- The data comes from official data.gov.in / Agmarknet mandi reports.",
    "",
    "DATA:",
    JSON.stringify(payload),
  ].join("\n");
}
