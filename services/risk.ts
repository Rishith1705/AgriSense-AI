import "server-only";
import { marketDispersion, rankMarkets, statsFromHistory } from "@/lib/analytics";
import { MARKETS, findMarketLocation, getCommodity } from "@/lib/catalog";
import { getCrop } from "@/lib/crops";
import { calculateLogistics, haversineKm } from "@/lib/logistics";
import { DEFAULT_WEIGHTS, buildWeatherAlerts, combineRisk, levelFromScore, logisticsRisk, marketRisk, weatherRisk } from "@/lib/risk";
import { HttpError } from "@/lib/api";
import type { CombinedRiskResult, CropRiskResult, GeoLocation } from "@/types";
import { getHistory, getPrices } from "./market";
import { getRoute } from "./routing";
import { saveRiskAssessment } from "./supabase";
import { getWeather } from "./weather";

export async function assessCropRisk(cropId: string, location: GeoLocation): Promise<CropRiskResult> {
  const crop = getCrop(cropId);
  if (!crop) throw new HttpError(422, "Unknown crop.");
  const weather = await getWeather(location.latitude, location.longitude);
  const risk = weatherRisk(crop, weather.days);
  return {
    crop: crop.name,
    location: location.name,
    score: risk.score,
    level: risk.level,
    factors: risk.factors,
    recommendations: risk.recommendations,
    summary: risk.summary,
    weather,
    alerts: buildWeatherAlerts(weather.days),
  };
}

function nearestMarket(location: GeoLocation) {
  return [...MARKETS].sort((a, b) => haversineKm(location, a) - haversineKm(location, b))[0];
}

export async function assessCombinedRisk(input: {
  commodity: string;
  cropId: string;
  location: GeoLocation;
  state?: string;
  destination?: GeoLocation;
  quantityQuintals: number;
  vehicleId: string;
  weights?: { market: number; weather: number; logistics: number };
  save: boolean;
}): Promise<CombinedRiskResult> {
  const commodity = getCommodity(input.commodity)?.name ?? input.commodity;
  const crop = getCrop(input.cropId);
  if (!crop) throw new HttpError(422, "Unknown crop.");

  const [prices, history, weather] = await Promise.all([
    getPrices({ commodity, state: input.state, limit: 1000 }),
    getHistory(commodity, { state: input.state, days: 90 }),
    getWeather(input.location.latitude, input.location.longitude),
  ]);

  // Market component
  const stats = statsFromHistory(history.points);
  const rankings = rankMarkets(prices.records);
  const market = marketRisk(stats, marketDispersion(rankings));

  // Weather component
  const weatherResult = weatherRisk(crop, weather.days);

  // Logistics component: explicit destination, else best-priced market with known coordinates.
  const bestKnown = rankings.map((r) => ({ r, loc: findMarketLocation(r.market) })).find((x) => x.loc);
  const destination: GeoLocation = input.destination ?? bestKnown?.loc ?? nearestMarket(input.location);
  const destPrice =
    rankings.find((r) => r.market.toLowerCase() === destination.name.toLowerCase())?.modalPrice ??
    bestKnown?.r.modalPrice ??
    stats.latest ??
    getCommodity(commodity)?.demoBasePrice ??
    2000;

  const route = await getRoute(input.location, destination);
  const logisticsCalc = calculateLogistics(
    {
      source: input.location,
      destination,
      commodity,
      quantityQuintals: input.quantityQuintals,
      vehicleId: input.vehicleId,
      destinationPrice: destPrice,
      localPrice: 0,
      loadingCostPerQuintal: 15,
      commissionPct: 2,
      marketFeePct: 1,
      returnTrip: false,
    },
    route,
  );
  const logistics = logisticsRisk({
    distanceKm: logisticsCalc.distanceKm,
    durationHours: logisticsCalc.durationHours,
    perishability: getCommodity(commodity)?.perishability ?? 0.3,
    costShare: logisticsCalc.grossValue > 0 ? logisticsCalc.costs.total / logisticsCalc.grossValue : 0,
  });
  logistics.factors.push({
    key: "destination",
    label: "Assumed destination",
    score: 0,
    detail: `${destination.name} at ₹${Math.round(destPrice).toLocaleString("en-IN")}/q, ${logisticsCalc.distanceKm} km (${route.source === "osrm" ? "road route" : "estimated"}).`,
  });

  const weights = input.weights ?? { ...DEFAULT_WEIGHTS };
  const combined = combineRisk(market, weatherResult, logistics, weights);

  const recommendations: string[] = [];
  const worst = [
    { name: "market", c: market },
    { name: "weather", c: weatherResult },
    { name: "logistics", c: logistics },
  ].sort((a, b) => b.c.score - a.c.score);
  if (worst[0].name === "market" && market.score >= 30) {
    recommendations.push("Market risk is the largest driver: stagger sales and compare several mandis before selling.");
  }
  if (worst[0].name === "logistics" && logistics.score >= 30) {
    recommendations.push("Logistics risk is the largest driver: consider a closer market or pooling transport with other farmers.");
  }
  recommendations.push(...weatherResult.recommendations.slice(0, 3));
  if (combined.level === "Low") recommendations.push("Overall risk is low — proceed with normal harvest and sales planning.");

  const result: CombinedRiskResult = {
    score: combined.score,
    level: levelFromScore(combined.score),
    weights,
    market,
    weather: { score: weatherResult.score, level: weatherResult.level, factors: weatherResult.factors },
    logistics,
    recommendations,
    inputs: {
      commodity,
      crop: crop.name,
      location: input.location.name,
      state: input.state ?? null,
      distanceKm: logisticsCalc.distanceKm,
    },
    sources: { prices: prices.source, history: history.source, weather: weather.source },
    savedId: null,
    generatedAt: new Date().toISOString(),
  };

  if (input.save) result.savedId = await saveRiskAssessment(result);
  return result;
}
