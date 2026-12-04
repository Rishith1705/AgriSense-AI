import type { PricePoint, PriceRecord, WeatherData, WeatherDay } from "@/types";
import { COMMODITIES, MARKETS, getCommodity, type MarketLocation } from "./catalog";
import { addDays, round, todayIST } from "./utils";

/**
 * DEMONSTRATION DATA GENERATOR
 * ----------------------------
 * Produces deterministic, realistic-looking synthetic prices and weather so
 * the app is fully usable without API credentials. Everything produced here
 * is tagged with source "demo" and must be labelled in the UI. It is NOT
 * market data and must never be presented as such.
 */

export const DEMO_PRICE_NOTICE =
  "Demonstration data: synthetic prices for exploring the app. These are NOT live or real market prices. Add a DATA_GOV_IN_API_KEY to load live mandi prices.";
export const DEMO_HISTORY_NOTICE =
  "Demonstration history: synthetic trend for illustration. Connect Supabase to accumulate real historical prices from daily live fetches.";
export const DEMO_WEATHER_NOTICE =
  "Demonstration weather: the live weather service could not be reached, so synthetic conditions are shown.";

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample via Box-Muller. */
function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const EPOCH = "2025-01-01";

/** Markets that trade a commodity in the demo dataset (~75% of the catalog, at least 8). */
export function demoMarketsFor(commodity: string): MarketLocation[] {
  const selected = MARKETS.filter((m) => hashString(`${commodity}|${m.id}`) % 100 < 75);
  return selected.length >= 8 ? selected : MARKETS.slice(0, 8);
}

const seriesCache = new Map<string, PricePoint[]>();

/** Full daily series from EPOCH to `endDate` for one commodity in one market. */
function fullSeries(commodity: string, marketId: string, endDate: string): PricePoint[] {
  const key = `${commodity}|${marketId}|${endDate}`;
  const cached = seriesCache.get(key);
  if (cached) return cached;

  const info = getCommodity(commodity) ?? COMMODITIES[0];
  const rand = mulberry32(hashString(`${commodity}|${marketId}`));
  const marketFactor = 0.88 + rand() * 0.24;
  const phase = rand() * Math.PI * 2;
  const seasonalAmp = info.demoVolatility * 4;
  const spread = 0.06 + rand() * 0.08;

  const points: PricePoint[] = [];
  let logDev = 0;
  let date = EPOCH;
  let i = 0;
  while (date <= endDate) {
    // Mean-reverting random walk in log space plus an annual seasonal cycle.
    logDev = logDev * 0.94 + gaussian(rand) * info.demoVolatility;
    const seasonal = 1 + seasonalAmp * Math.sin((2 * Math.PI * i) / 365 + phase);
    const modal = Math.round(info.demoBasePrice * marketFactor * seasonal * Math.exp(logDev));
    const s = spread * (0.8 + rand() * 0.4);
    points.push({
      date,
      modalPrice: modal,
      minPrice: Math.round(modal * (1 - s)),
      maxPrice: Math.round(modal * (1 + s * 0.9)),
    });
    date = addDays(date, 1);
    i++;
  }
  if (seriesCache.size > 500) seriesCache.clear();
  seriesCache.set(key, points);
  return points;
}

export function demoHistory(commodity: string, marketId: string, days: number, endDate = todayIST()): PricePoint[] {
  const series = fullSeries(commodity, marketId, endDate);
  return series.slice(-days);
}

/** Average across demo markets (optionally within a state) per day. */
export function demoAverageHistory(commodity: string, days: number, state?: string | null, endDate = todayIST()): PricePoint[] {
  const markets = demoMarketsFor(commodity).filter((m) => !state || m.state === state);
  const list = markets.length ? markets : demoMarketsFor(commodity);
  const all = list.map((m) => demoHistory(commodity, m.id, days, endDate));
  return all[0].map((p, idx) => {
    const n = all.length;
    return {
      date: p.date,
      modalPrice: Math.round(all.reduce((a, s) => a + s[idx].modalPrice, 0) / n),
      minPrice: Math.round(all.reduce((a, s) => a + s[idx].minPrice, 0) / n),
      maxPrice: Math.round(all.reduce((a, s) => a + s[idx].maxPrice, 0) / n),
    };
  });
}

/** Today's demo price record for every market trading the commodity. */
export function demoRecords(commodity: string, endDate = todayIST()): PriceRecord[] {
  const info = getCommodity(commodity);
  const name = info?.name ?? commodity;
  return demoMarketsFor(name).map((m) => {
    const last = demoHistory(name, m.id, 1, endDate)[0];
    return {
      state: m.state,
      district: m.district,
      market: m.market,
      commodity: name,
      variety: "Other",
      grade: "FAQ",
      arrivalDate: last.date,
      minPrice: last.minPrice,
      maxPrice: last.maxPrice,
      modalPrice: last.modalPrice,
    };
  });
}

/** Synthetic weather used only if Open-Meteo is unreachable. */
export function demoWeather(latitude: number, longitude: number, today = todayIST()): WeatherData {
  const rand = mulberry32(hashString(`${latitude.toFixed(1)}|${longitude.toFixed(1)}|${today}`));
  const baseMax = 30 - (latitude - 20) * 0.4;
  const days: WeatherDay[] = [];
  for (let i = -7; i < 7; i++) {
    const rainy = rand() < 0.25;
    days.push({
      date: addDays(today, i),
      tempMax: round(baseMax + gaussian(rand) * 2, 1),
      tempMin: round(baseMax - 11 + gaussian(rand) * 2, 1),
      precipitation: rainy ? round(rand() * 25, 1) : 0,
      precipitationProbability: rainy ? Math.round(50 + rand() * 40) : Math.round(rand() * 20),
      windSpeedMax: round(8 + rand() * 18, 1),
      humidityMean: Math.round(45 + rand() * 35),
      et0: round(3 + rand() * 2, 2),
      observed: i < 0,
    });
  }
  return {
    latitude,
    longitude,
    timezone: "Asia/Kolkata",
    current: {
      time: `${today}T12:00`,
      temperature: round(baseMax - 2, 1),
      humidity: 55,
      precipitation: 0,
      windSpeed: 10,
      weatherCode: 1,
      description: "Mainly clear",
    },
    days,
    source: "demo",
    fetchedAt: new Date().toISOString(),
    notice: DEMO_WEATHER_NOTICE,
  };
}
