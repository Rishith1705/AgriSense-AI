import type { PriceStats, RiskComponent, RiskFactor, RiskLevel, WeatherAlert, WeatherDay } from "@/types";
import type { CropProfile } from "./crops";
import { clamp, round } from "./utils";

export function levelFromScore(score: number): RiskLevel {
  if (score < 30) return "Low";
  if (score < 55) return "Moderate";
  if (score < 75) return "High";
  return "Severe";
}

function component(factors: RiskFactor[], score: number): RiskComponent {
  const s = Math.round(clamp(score));
  return { score: s, level: levelFromScore(s), factors: factors.map((f) => ({ ...f, score: Math.round(clamp(f.score)) })) };
}

/** Blend that lets one severe factor dominate while still reflecting the rest. */
function blend(factors: RiskFactor[], weights: number[]): number {
  const weighted = factors.reduce((acc, f, i) => acc + clamp(f.score) * weights[i], 0) / weights.reduce((a, b) => a + b, 0);
  const worst = Math.max(...factors.map((f) => clamp(f.score)));
  return 0.6 * weighted + 0.4 * worst;
}

// ------------------------------------------------------------------ market ---

export function marketRisk(stats: PriceStats, dispersion: number): RiskComponent {
  const volPct = stats.volatility * 100;
  const factors: RiskFactor[] = [
    {
      key: "volatility",
      label: "Price volatility",
      score: (volPct / 6) * 100,
      detail: `Daily price swings average ${volPct.toFixed(1)}%.`,
    },
    {
      key: "trend",
      label: "Downward trend",
      score: stats.weeklyTrendPct < 0 ? -stats.weeklyTrendPct * 10 : 0,
      detail:
        stats.weeklyTrendPct < 0
          ? `Prices are falling about ${Math.abs(stats.weeklyTrendPct).toFixed(1)}% per week.`
          : `Prices are ${stats.weeklyTrendPct > 1.5 ? "rising" : "stable"} (${stats.weeklyTrendPct.toFixed(1)}% per week).`,
    },
    {
      key: "dispersion",
      label: "Market price dispersion",
      score: dispersion * 100 * 4,
      detail: `Modal prices vary ${(dispersion * 100).toFixed(1)}% across markets.`,
    },
  ];
  return component(factors, blend(factors, [0.45, 0.35, 0.2]));
}

// ----------------------------------------------------------------- weather ---

export interface WeatherRiskResult extends RiskComponent {
  recommendations: string[];
  summary: { pastRainMm: number; forecastRainMm: number; avgMaxTemp: number; avgMinTemp: number; maxWind: number };
}

export function weatherRisk(crop: CropProfile, days: WeatherDay[]): WeatherRiskResult {
  const forecast = days.filter((d) => !d.observed);
  const past = days.filter((d) => d.observed);
  const window = forecast.length ? forecast : days;

  const maxTemp = Math.max(...window.map((d) => d.tempMax));
  const minTemp = Math.min(...window.map((d) => d.tempMin));
  const maxDailyRain = Math.max(0, ...window.map((d) => d.precipitation));
  const forecastRain = window.reduce((a, d) => a + d.precipitation, 0);
  const pastRain = past.reduce((a, d) => a + d.precipitation, 0);
  const maxWind = Math.max(...window.map((d) => d.windSpeedMax));
  const heatDays = window.filter((d) => d.tempMax >= crop.heatStress).length;
  const coldDays = window.filter((d) => d.tempMin <= crop.coldStress).length;
  const humidDays = window.filter(
    (d) => d.humidityMean !== null && d.humidityMean >= crop.diseaseHumidity && (d.tempMax + d.tempMin) / 2 >= 15 && (d.tempMax + d.tempMin) / 2 <= 32,
  ).length;

  const twoWeekNeed = crop.weeklyWaterNeed * ((past.length + window.length) / 7);
  const totalRain = pastRain + forecastRain;
  const deficit = twoWeekNeed > 0 ? Math.max(0, 1 - totalRain / twoWeekNeed) : 0;

  const factors: RiskFactor[] = [
    {
      key: "heat",
      label: "Heat stress",
      score: ((maxTemp - (crop.heatStress - 3)) / 9) * 100,
      detail: `Max ${maxTemp.toFixed(1)}°C vs stress threshold ${crop.heatStress}°C${heatDays ? ` (${heatDays} day${heatDays > 1 ? "s" : ""} above)` : ""}.`,
    },
    {
      key: "cold",
      label: "Cold / frost",
      score: ((crop.coldStress + 3 - minTemp) / 9) * 100,
      detail: `Min ${minTemp.toFixed(1)}°C vs cold threshold ${crop.coldStress}°C${coldDays ? ` (${coldDays} day${coldDays > 1 ? "s" : ""} below)` : ""}.`,
    },
    {
      key: "excess_rain",
      label: "Excess rainfall",
      score: Math.max(maxDailyRain / crop.excessRainDaily, forecastRain / (crop.weeklyWaterNeed * 3)) * 70,
      detail: `Forecast ${forecastRain.toFixed(0)} mm total, heaviest day ${maxDailyRain.toFixed(0)} mm.`,
    },
    {
      key: "water_deficit",
      label: "Rainfall deficit",
      // Capped: many crops are irrigated, so a dry spell alone is not severe.
      score: deficit * 80,
      detail: `${totalRain.toFixed(0)} mm rain vs ~${twoWeekNeed.toFixed(0)} mm crop need over ${past.length + window.length} days.`,
    },
    {
      key: "wind",
      label: "Strong wind",
      score: ((maxWind - crop.windDamage * 0.6) / (crop.windDamage * 0.6)) * 100,
      detail: `Peak wind ${maxWind.toFixed(0)} km/h (damage risk from ~${crop.windDamage} km/h).`,
    },
    {
      key: "disease",
      label: "Disease-favourable humidity",
      score: (humidDays / 4) * 100,
      detail: `${humidDays} forecast day${humidDays === 1 ? "" : "s"} with humidity ≥ ${crop.diseaseHumidity}% at mild temperatures.`,
    },
  ];

  const recommendations: string[] = [];
  const s = Object.fromEntries(factors.map((f) => [f.key, clamp(f.score)]));
  if (s.heat >= 40) recommendations.push(`Irrigate in the early morning or evening and consider mulching to protect ${crop.name} from heat stress.`);
  if (s.cold >= 40) recommendations.push("Apply light irrigation before cold nights and use smoke/cover protection against frost injury.");
  if (s.excess_rain >= 40) recommendations.push("Clear field drainage channels, postpone fertiliser and pesticide sprays, and harvest mature produce before heavy rain.");
  if (s.water_deficit >= 40) recommendations.push(`Rainfall is below the crop's needs — schedule irrigation (~${crop.weeklyWaterNeed} mm/week) and conserve soil moisture.`);
  if (s.wind >= 40) recommendations.push("Stake or support tall plants and avoid spraying during high winds.");
  if (s.disease >= 40) recommendations.push("Scout for fungal diseases and plan a preventive fungicide spray in a dry window.");
  if (recommendations.length === 0) recommendations.push("Conditions look favourable. Continue routine monitoring and field operations.");

  const score = blend(factors, [1.2, 1, 1.2, 0.6, 0.8, 1]);
  return {
    ...component(factors, score),
    recommendations,
    summary: {
      pastRainMm: round(pastRain, 1),
      forecastRainMm: round(forecastRain, 1),
      avgMaxTemp: round(window.reduce((a, d) => a + d.tempMax, 0) / window.length, 1),
      avgMinTemp: round(window.reduce((a, d) => a + d.tempMin, 0) / window.length, 1),
      maxWind: round(maxWind, 1),
    },
  };
}

/** Generic weather alerts based on IMD-style thresholds (crop-independent). */
export function buildWeatherAlerts(days: WeatherDay[]): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  for (const d of days.filter((x) => !x.observed)) {
    if (d.precipitation >= 115.6) {
      alerts.push({ id: `vhr-${d.date}`, severity: "danger", title: "Very heavy rainfall", message: `${d.precipitation.toFixed(0)} mm expected. Risk of waterlogging and crop damage.`, date: d.date });
    } else if (d.precipitation >= 64.5) {
      alerts.push({ id: `hr-${d.date}`, severity: "warning", title: "Heavy rainfall", message: `${d.precipitation.toFixed(0)} mm expected. Ensure field drainage.`, date: d.date });
    }
    if (d.tempMax >= 45) {
      alerts.push({ id: `sh-${d.date}`, severity: "danger", title: "Severe heat", message: `Maximum of ${d.tempMax.toFixed(1)}°C forecast.`, date: d.date });
    } else if (d.tempMax >= 40) {
      alerts.push({ id: `h-${d.date}`, severity: "warning", title: "Heatwave conditions", message: `Maximum of ${d.tempMax.toFixed(1)}°C forecast. Irrigate during cooler hours.`, date: d.date });
    }
    if (d.tempMin <= 4) {
      alerts.push({ id: `c-${d.date}`, severity: "warning", title: "Cold wave / frost risk", message: `Minimum of ${d.tempMin.toFixed(1)}°C forecast.`, date: d.date });
    }
    if (d.windSpeedMax >= 50) {
      alerts.push({ id: `w-${d.date}`, severity: "warning", title: "Strong winds", message: `Gusty winds up to ${d.windSpeedMax.toFixed(0)} km/h.`, date: d.date });
    }
  }
  return alerts;
}

// --------------------------------------------------------------- logistics ---

export function logisticsRisk(input: {
  distanceKm: number;
  durationHours: number;
  perishability: number;
  costShare: number;
}): RiskComponent {
  const factors: RiskFactor[] = [
    {
      key: "distance",
      label: "Transport distance",
      score: (input.distanceKm / 800) * 100,
      detail: `${input.distanceKm.toFixed(0)} km route (~${input.durationHours.toFixed(1)} h).`,
    },
    {
      key: "perishability",
      label: "Spoilage exposure",
      score: input.perishability * Math.min(1, input.durationHours / 36) * 100 * 1.4,
      detail: `Perishability ${(input.perishability * 100).toFixed(0)}% over ~${input.durationHours.toFixed(1)} h in transit.`,
    },
    {
      key: "cost",
      label: "Logistics cost burden",
      score: (input.costShare / 0.25) * 100,
      detail: `Logistics costs take ${(input.costShare * 100).toFixed(1)}% of the sale value.`,
    },
  ];
  return component(factors, blend(factors, [0.3, 0.35, 0.35]));
}

// ---------------------------------------------------------------- combined ---

export const DEFAULT_WEIGHTS = { market: 0.4, weather: 0.35, logistics: 0.25 } as const;

export function combineRisk(
  market: RiskComponent,
  weather: RiskComponent,
  logistics: RiskComponent,
  weights: { market: number; weather: number; logistics: number } = DEFAULT_WEIGHTS,
): { score: number; level: RiskLevel } {
  const total = weights.market + weights.weather + weights.logistics;
  const score = Math.round(
    (market.score * weights.market + weather.score * weights.weather + logistics.score * weights.logistics) / total,
  );
  return { score, level: levelFromScore(score) };
}
