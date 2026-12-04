import type { GeoLocation } from "@/types";

/**
 * Reference catalog. Commodity names follow Agmarknet / data.gov.in naming so
 * they can be used directly as API filters. Base prices are ONLY used to
 * generate clearly-labelled demonstration data; they are not market quotes.
 */
export interface CommodityInfo {
  name: string;
  category: "Cereal" | "Pulse" | "Oilseed" | "Vegetable" | "Fruit" | "Fibre" | "Spice";
  /** Demo-data anchor, INR/quintal. */
  demoBasePrice: number;
  /** 0 (durable) .. 1 (highly perishable); drives spoilage and logistics risk. */
  perishability: number;
  /** Typical relative daily price noise for demo data. */
  demoVolatility: number;
}

export const COMMODITIES: CommodityInfo[] = [
  { name: "Onion", category: "Vegetable", demoBasePrice: 1900, perishability: 0.45, demoVolatility: 0.035 },
  { name: "Tomato", category: "Vegetable", demoBasePrice: 1600, perishability: 0.9, demoVolatility: 0.055 },
  { name: "Potato", category: "Vegetable", demoBasePrice: 1350, perishability: 0.35, demoVolatility: 0.025 },
  { name: "Green Chilli", category: "Vegetable", demoBasePrice: 3200, perishability: 0.8, demoVolatility: 0.045 },
  { name: "Cauliflower", category: "Vegetable", demoBasePrice: 1500, perishability: 0.85, demoVolatility: 0.05 },
  { name: "Banana", category: "Fruit", demoBasePrice: 1800, perishability: 0.75, demoVolatility: 0.03 },
  { name: "Wheat", category: "Cereal", demoBasePrice: 2450, perishability: 0.05, demoVolatility: 0.008 },
  { name: "Paddy(Dhan)(Common)", category: "Cereal", demoBasePrice: 2300, perishability: 0.05, demoVolatility: 0.008 },
  { name: "Maize", category: "Cereal", demoBasePrice: 2150, perishability: 0.08, demoVolatility: 0.012 },
  { name: "Bajra(Pearl Millet/Cumbu)", category: "Cereal", demoBasePrice: 2400, perishability: 0.06, demoVolatility: 0.01 },
  { name: "Arhar (Tur/Red Gram)(Whole)", category: "Pulse", demoBasePrice: 8200, perishability: 0.05, demoVolatility: 0.012 },
  { name: "Bengal Gram(Gram)(Whole)", category: "Pulse", demoBasePrice: 5900, perishability: 0.05, demoVolatility: 0.01 },
  { name: "Soyabean", category: "Oilseed", demoBasePrice: 4500, perishability: 0.06, demoVolatility: 0.012 },
  { name: "Mustard", category: "Oilseed", demoBasePrice: 5700, perishability: 0.05, demoVolatility: 0.01 },
  { name: "Groundnut", category: "Oilseed", demoBasePrice: 6300, perishability: 0.1, demoVolatility: 0.012 },
  { name: "Cotton", category: "Fibre", demoBasePrice: 7100, perishability: 0.04, demoVolatility: 0.01 },
  { name: "Turmeric", category: "Spice", demoBasePrice: 13500, perishability: 0.05, demoVolatility: 0.018 },
];

export const COMMODITY_NAMES = COMMODITIES.map((c) => c.name);

export function getCommodity(name: string): CommodityInfo | undefined {
  const n = name.trim().toLowerCase();
  return COMMODITIES.find((c) => c.name.toLowerCase() === n);
}

/** Short display label, e.g. "Arhar (Tur/Red Gram)(Whole)" -> "Arhar". */
export function commodityLabel(name: string): string {
  return name.replace(/\s*\(.*$/, "").trim() || name;
}

export interface MarketLocation extends GeoLocation {
  market: string;
  district: string;
  state: string;
}

/** Major APMC mandis with approximate coordinates (used for maps, weather and logistics presets). */
export const MARKETS: MarketLocation[] = [
  { id: "lasalgaon", name: "Lasalgaon", market: "Lasalgaon", district: "Nashik", state: "Maharashtra", latitude: 20.1495, longitude: 74.2327 },
  { id: "nashik", name: "Nashik", market: "Nashik", district: "Nashik", state: "Maharashtra", latitude: 19.9975, longitude: 73.7898 },
  { id: "pune", name: "Pune", market: "Pune", district: "Pune", state: "Maharashtra", latitude: 18.5204, longitude: 73.8567 },
  { id: "indore", name: "Indore", market: "Indore", district: "Indore", state: "Madhya Pradesh", latitude: 22.7196, longitude: 75.8577 },
  { id: "bhopal", name: "Bhopal", market: "Bhopal", district: "Bhopal", state: "Madhya Pradesh", latitude: 23.2599, longitude: 77.4126 },
  { id: "agra", name: "Agra", market: "Agra", district: "Agra", state: "Uttar Pradesh", latitude: 27.1767, longitude: 78.0081 },
  { id: "lucknow", name: "Lucknow", market: "Lucknow", district: "Lucknow", state: "Uttar Pradesh", latitude: 26.8467, longitude: 80.9462 },
  { id: "khanna", name: "Khanna", market: "Khanna", district: "Ludhiana", state: "Punjab", latitude: 30.7046, longitude: 76.2219 },
  { id: "ludhiana", name: "Ludhiana", market: "Ludhiana", district: "Ludhiana", state: "Punjab", latitude: 30.901, longitude: 75.8573 },
  { id: "azadpur", name: "Azadpur", market: "Azadpur", district: "North Delhi", state: "NCT of Delhi", latitude: 28.7106, longitude: 77.1767 },
  { id: "jaipur", name: "Jaipur (F&V)", market: "Jaipur (F&V)", district: "Jaipur", state: "Rajasthan", latitude: 26.9124, longitude: 75.7873 },
  { id: "kota", name: "Kota", market: "Kota", district: "Kota", state: "Rajasthan", latitude: 25.2138, longitude: 75.8648 },
  { id: "rajkot", name: "Rajkot", market: "Rajkot", district: "Rajkot", state: "Gujarat", latitude: 22.3039, longitude: 70.8022 },
  { id: "ahmedabad", name: "Ahmedabad", market: "Ahmedabad", district: "Ahmedabad", state: "Gujarat", latitude: 23.0225, longitude: 72.5714 },
  { id: "bangalore", name: "Bangalore", market: "Bangalore", district: "Bangalore", state: "Karnataka", latitude: 12.9716, longitude: 77.5946 },
  { id: "kolar", name: "Kolar", market: "Kolar", district: "Kolar", state: "Karnataka", latitude: 13.1367, longitude: 78.1292 },
  { id: "bowenpally", name: "Bowenpally", market: "Bowenpally", district: "Hyderabad", state: "Telangana", latitude: 17.4733, longitude: 78.4846 },
  { id: "warangal", name: "Warangal", market: "Warangal", district: "Warangal", state: "Telangana", latitude: 17.9689, longitude: 79.5941 },
  { id: "kurnool", name: "Kurnool", market: "Kurnool", district: "Kurnool", state: "Andhra Pradesh", latitude: 15.8281, longitude: 78.0373 },
  { id: "guntur", name: "Guntur", market: "Guntur", district: "Guntur", state: "Andhra Pradesh", latitude: 16.3067, longitude: 80.4365 },
  { id: "koyambedu", name: "Koyambedu", market: "Koyambedu", district: "Chennai", state: "Tamil Nadu", latitude: 13.0694, longitude: 80.1948 },
  { id: "coimbatore", name: "Coimbatore", market: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu", latitude: 11.0168, longitude: 76.9558 },
  { id: "kolkata", name: "Kolkata", market: "Kolkata", district: "Kolkata", state: "West Bengal", latitude: 22.5726, longitude: 88.3639 },
  { id: "patna", name: "Patna", market: "Patna", district: "Patna", state: "Bihar", latitude: 25.5941, longitude: 85.1376 },
];

export const STATES = [...new Set(MARKETS.map((m) => m.state))].sort();

export function findMarketLocation(market: string): MarketLocation | undefined {
  const n = market.trim().toLowerCase();
  return MARKETS.find((m) => m.market.toLowerCase() === n || m.id === n);
}

export function getMarketById(id: string): MarketLocation | undefined {
  return MARKETS.find((m) => m.id === id);
}
