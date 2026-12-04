/**
 * Agronomic thresholds used by the crop-risk engine. Values are general
 * guidance ranges from common agronomy references for Indian conditions and
 * are intended for decision support, not as a substitute for local advisories.
 */
export interface CropProfile {
  id: string;
  name: string;
  /** Matching market commodity name in the catalog. */
  commodity: string;
  season: string;
  optimalTemp: [number, number];
  /** Daily max temperature (°C) above which heat stress is likely. */
  heatStress: number;
  /** Daily min temperature (°C) below which cold injury is likely. */
  coldStress: number;
  /** Approximate weekly water need (mm) during active growth. */
  weeklyWaterNeed: number;
  /** Daily rainfall (mm) above which waterlogging/damage is likely. */
  excessRainDaily: number;
  /** Mean relative humidity (%) above which fungal disease pressure rises. */
  diseaseHumidity: number;
  /** Wind speed (km/h) above which lodging/flower drop is likely. */
  windDamage: number;
}

export const CROPS: CropProfile[] = [
  { id: "wheat", name: "Wheat", commodity: "Wheat", season: "Rabi", optimalTemp: [12, 25], heatStress: 32, coldStress: 2, weeklyWaterNeed: 30, excessRainDaily: 50, diseaseHumidity: 85, windDamage: 45 },
  { id: "paddy", name: "Rice (Paddy)", commodity: "Paddy(Dhan)(Common)", season: "Kharif", optimalTemp: [20, 35], heatStress: 38, coldStress: 12, weeklyWaterNeed: 55, excessRainDaily: 120, diseaseHumidity: 90, windDamage: 50 },
  { id: "maize", name: "Maize", commodity: "Maize", season: "Kharif / Rabi", optimalTemp: [18, 32], heatStress: 36, coldStress: 8, weeklyWaterNeed: 35, excessRainDaily: 60, diseaseHumidity: 88, windDamage: 45 },
  { id: "cotton", name: "Cotton", commodity: "Cotton", season: "Kharif", optimalTemp: [21, 35], heatStress: 40, coldStress: 12, weeklyWaterNeed: 35, excessRainDaily: 65, diseaseHumidity: 85, windDamage: 50 },
  { id: "soybean", name: "Soybean", commodity: "Soyabean", season: "Kharif", optimalTemp: [20, 32], heatStress: 36, coldStress: 10, weeklyWaterNeed: 35, excessRainDaily: 65, diseaseHumidity: 88, windDamage: 50 },
  { id: "tomato", name: "Tomato", commodity: "Tomato", season: "All seasons", optimalTemp: [18, 29], heatStress: 34, coldStress: 8, weeklyWaterNeed: 30, excessRainDaily: 40, diseaseHumidity: 80, windDamage: 40 },
  { id: "onion", name: "Onion", commodity: "Onion", season: "Rabi / Kharif", optimalTemp: [13, 28], heatStress: 35, coldStress: 5, weeklyWaterNeed: 25, excessRainDaily: 45, diseaseHumidity: 82, windDamage: 50 },
  { id: "potato", name: "Potato", commodity: "Potato", season: "Rabi", optimalTemp: [14, 24], heatStress: 30, coldStress: 2, weeklyWaterNeed: 28, excessRainDaily: 45, diseaseHumidity: 85, windDamage: 50 },
  { id: "chilli", name: "Chilli", commodity: "Green Chilli", season: "Kharif / Rabi", optimalTemp: [20, 30], heatStress: 35, coldStress: 10, weeklyWaterNeed: 30, excessRainDaily: 45, diseaseHumidity: 82, windDamage: 40 },
  { id: "banana", name: "Banana", commodity: "Banana", season: "Perennial", optimalTemp: [20, 33], heatStress: 38, coldStress: 10, weeklyWaterNeed: 45, excessRainDaily: 80, diseaseHumidity: 88, windDamage: 35 },
  { id: "groundnut", name: "Groundnut", commodity: "Groundnut", season: "Kharif", optimalTemp: [22, 33], heatStress: 37, coldStress: 12, weeklyWaterNeed: 30, excessRainDaily: 60, diseaseHumidity: 88, windDamage: 50 },
  { id: "mustard", name: "Mustard", commodity: "Mustard", season: "Rabi", optimalTemp: [10, 25], heatStress: 30, coldStress: 3, weeklyWaterNeed: 20, excessRainDaily: 45, diseaseHumidity: 85, windDamage: 45 },
  { id: "chickpea", name: "Chickpea (Gram)", commodity: "Bengal Gram(Gram)(Whole)", season: "Rabi", optimalTemp: [12, 28], heatStress: 33, coldStress: 3, weeklyWaterNeed: 18, excessRainDaily: 40, diseaseHumidity: 85, windDamage: 50 },
  { id: "pigeonpea", name: "Pigeon pea (Tur)", commodity: "Arhar (Tur/Red Gram)(Whole)", season: "Kharif", optimalTemp: [18, 32], heatStress: 37, coldStress: 6, weeklyWaterNeed: 25, excessRainDaily: 60, diseaseHumidity: 88, windDamage: 50 },
];

export function getCrop(id: string): CropProfile | undefined {
  return CROPS.find((c) => c.id === id);
}

export function cropForCommodity(commodity: string): CropProfile | undefined {
  return CROPS.find((c) => c.commodity.toLowerCase() === commodity.toLowerCase());
}
