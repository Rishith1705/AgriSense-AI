/** Where a piece of data came from. "demo" data is synthetic and must be labelled as such. */
export type DataSource = "data.gov.in" | "supabase" | "open-meteo" | "osrm" | "estimate" | "demo";

export type RiskLevel = "Low" | "Moderate" | "High" | "Severe";

// ---------------------------------------------------------------- market ---

export interface PriceRecord {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  /** ISO date, YYYY-MM-DD */
  arrivalDate: string;
  /** Prices are in INR per quintal (100 kg). */
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface PricesResponse {
  records: PriceRecord[];
  source: DataSource;
  fetchedAt: string;
  /** Human-readable explanation when demo/fallback data is served. */
  notice?: string;
}

export interface PricePoint {
  date: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface HistoryResponse {
  commodity: string;
  market: string | null;
  state: string | null;
  points: PricePoint[];
  source: DataSource;
  notice?: string;
}

export interface CommoditySummary {
  commodity: string;
  avgModalPrice: number;
  minPrice: number;
  maxPrice: number;
  marketCount: number;
  changePct7d: number | null;
  trend: { date: string; price: number }[];
}

export interface MarketSummaryResponse {
  summaries: CommoditySummary[];
  priceSource: DataSource;
  historySource: DataSource;
  fetchedAt: string;
  notice?: string;
}

export interface PriceStats {
  count: number;
  mean: number;
  min: number;
  max: number;
  stdDev: number;
  /** Coefficient of variation (stdDev / mean), 0..1+ */
  volatility: number;
  /** Linear-regression trend, percent change per 7 days relative to the mean. */
  weeklyTrendPct: number;
  /** Change between the first and last observation, percent. */
  changePct: number;
  latest: number;
}

export interface MarketRanking {
  market: string;
  district: string;
  state: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  /** Difference from the mean modal price across markets, percent. */
  premiumPct: number;
}

// --------------------------------------------------------------- weather ---

export interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  precipitationProbability: number | null;
  windSpeedMax: number;
  humidityMean: number | null;
  et0: number | null;
  /** true for observed (past) days, false for forecast days. */
  observed: boolean;
}

export interface WeatherCurrent {
  time: string;
  temperature: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
  weatherCode: number;
  description: string;
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  timezone: string;
  current: WeatherCurrent | null;
  days: WeatherDay[];
  source: DataSource;
  fetchedAt: string;
  notice?: string;
}

export interface WeatherAlert {
  id: string;
  severity: "info" | "warning" | "danger";
  title: string;
  message: string;
  date: string;
}

export interface GeoLocation {
  id: string;
  name: string;
  district?: string;
  state?: string;
  latitude: number;
  longitude: number;
}

// ------------------------------------------------------------------ risk ---

export interface RiskFactor {
  key: string;
  label: string;
  /** 0-100 */
  score: number;
  detail: string;
}

export interface RiskComponent {
  score: number;
  level: RiskLevel;
  factors: RiskFactor[];
}

export interface CropRiskResult extends RiskComponent {
  crop: string;
  location: string;
  recommendations: string[];
  weather: WeatherData;
  alerts: WeatherAlert[];
  summary: {
    pastRainMm: number;
    forecastRainMm: number;
    avgMaxTemp: number;
    avgMinTemp: number;
    maxWind: number;
  };
}

export interface CombinedRiskResult {
  score: number;
  level: RiskLevel;
  weights: { market: number; weather: number; logistics: number };
  market: RiskComponent;
  weather: RiskComponent;
  logistics: RiskComponent;
  recommendations: string[];
  inputs: {
    commodity: string;
    crop: string;
    location: string;
    state: string | null;
    distanceKm: number;
  };
  sources: { prices: DataSource; history: DataSource; weather: DataSource };
  savedId: string | null;
  generatedAt: string;
}

// ------------------------------------------------------------- logistics ---

export interface VehicleType {
  id: string;
  label: string;
  capacityQuintals: number;
  ratePerKm: number;
}

export interface LogisticsInput {
  source: GeoLocation;
  destination: GeoLocation;
  commodity: string;
  quantityQuintals: number;
  vehicleId: string;
  /** Expected modal price at destination market, INR/quintal. */
  destinationPrice: number;
  /** Price available at/near the source (local sale), INR/quintal. */
  localPrice: number;
  ratePerKmOverride?: number;
  loadingCostPerQuintal: number;
  commissionPct: number;
  marketFeePct: number;
  returnTrip: boolean;
}

export interface LogisticsResult {
  distanceKm: number;
  distanceSource: DataSource;
  durationHours: number;
  route: [number, number][];
  vehicle: VehicleType;
  trips: number;
  costs: {
    transport: number;
    loading: number;
    commission: number;
    marketFee: number;
    spoilage: number;
    total: number;
  };
  grossValue: number;
  netValue: number;
  netPerQuintal: number;
  localNetValue: number;
  advantage: number;
  recommendation: string;
  breakEvenPrice: number;
  spoilagePct: number;
}

// -------------------------------------------------------------------- AI ---

export interface AiInsight {
  summary: string;
  trend: { direction: "rising" | "falling" | "stable"; explanation: string };
  volatility: { level: RiskLevel; explanation: string };
  bestMarkets: { market: string; reason: string }[];
  recommendations: string[];
  risks: { title: string; explanation: string }[];
}

export interface AiInsightResponse {
  insight: AiInsight;
  engine: "gemini" | "rule-based";
  model: string | null;
  notice?: string;
  stats: PriceStats;
  rankings: MarketRanking[];
  sources: { prices: DataSource; history: DataSource };
  generatedAt: string;
}

// ---------------------------------------------------------------- status ---

export interface IntegrationStatus {
  mode: "live" | "demo";
  integrations: {
    dataGovIn: boolean;
    gemini: boolean;
    supabase: boolean;
    openMeteo: boolean;
    osrm: boolean;
  };
  geminiModel: string | null;
}
