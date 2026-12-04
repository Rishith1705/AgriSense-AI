import type { DataSource, LogisticsInput, LogisticsResult, VehicleType } from "@/types";
import { getCommodity } from "./catalog";
import { round } from "./utils";

/** Indicative hire rates (INR per loaded km). Users can override in the UI. */
export const VEHICLES: VehicleType[] = [
  { id: "mini", label: "Mini truck (~1 t)", capacityQuintals: 10, ratePerKm: 18 },
  { id: "pickup", label: "Pickup (~2.5 t)", capacityQuintals: 25, ratePerKm: 26 },
  { id: "tractor", label: "Tractor-trolley (~5 t)", capacityQuintals: 50, ratePerKm: 30 },
  { id: "medium", label: "Medium truck (~9 t)", capacityQuintals: 90, ratePerKm: 42 },
  { id: "heavy", label: "Heavy truck (~16 t)", capacityQuintals: 160, ratePerKm: 55 },
];

/** Typical ratio of road distance to straight-line distance in India. */
export const ROAD_FACTOR = 1.3;
/** Average loaded truck speed including stops, km/h. */
export const AVG_SPEED_KMH = 40;
/** Maximum fraction of value lost for a fully perishable commodity over 48 h. */
const MAX_SPOILAGE = 0.12;

export function getVehicle(id: string): VehicleType {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[2];
}

export function haversineKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function estimateRoad(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): { distanceKm: number; durationHours: number } {
  const distanceKm = round(haversineKm(a, b) * ROAD_FACTOR, 1);
  return { distanceKm, durationHours: round(distanceKm / AVG_SPEED_KMH, 2) };
}

export function calculateLogistics(
  input: LogisticsInput,
  route: { distanceKm: number; durationHours: number; source: DataSource; geometry: [number, number][] },
): LogisticsResult {
  const vehicle = getVehicle(input.vehicleId);
  const rate = input.ratePerKmOverride && input.ratePerKmOverride > 0 ? input.ratePerKmOverride : vehicle.ratePerKm;
  const q = input.quantityQuintals;
  const trips = Math.max(1, Math.ceil(q / vehicle.capacityQuintals));
  const perishability = getCommodity(input.commodity)?.perishability ?? 0.3;

  const transport = trips * route.distanceKm * rate * (input.returnTrip ? 1.5 : 1);
  const loading = q * input.loadingCostPerQuintal;
  const grossValue = q * input.destinationPrice;
  const commission = (grossValue * input.commissionPct) / 100;
  const marketFee = (grossValue * input.marketFeePct) / 100;
  const spoilagePct = perishability * Math.min(1, route.durationHours / 48) * MAX_SPOILAGE;
  const spoilage = grossValue * spoilagePct;
  const total = transport + loading + commission + marketFee + spoilage;
  const netValue = grossValue - total;

  const feeShare = (input.commissionPct + input.marketFeePct) / 100;
  const localNetValue = q * input.localPrice * (1 - feeShare);
  const advantage = netValue - localNetValue;

  const denom = q * (1 - feeShare - spoilagePct);
  const breakEvenPrice = denom > 0 ? (localNetValue + transport + loading) / denom : 0;

  let recommendation: string;
  if (input.localPrice <= 0) {
    recommendation = `Selling at ${input.destination.name} yields an estimated net ${formatShort(netValue)} after all costs.`;
  } else if (advantage > grossValue * 0.02) {
    recommendation = `Transporting to ${input.destination.name} is estimated to earn ${formatShort(advantage)} more than selling locally.`;
  } else if (advantage < 0) {
    recommendation = `Selling locally is better by about ${formatShort(-advantage)}. ${input.destination.name} needs at least ${formatShort(breakEvenPrice)}/q to break even.`;
  } else {
    recommendation = `The gain from transporting is marginal (${formatShort(advantage)}). Consider local sale to avoid transit risk.`;
  }

  return {
    distanceKm: round(route.distanceKm, 1),
    distanceSource: route.source,
    durationHours: round(route.durationHours, 1),
    route: route.geometry,
    vehicle: { ...vehicle, ratePerKm: rate },
    trips,
    costs: {
      transport: Math.round(transport),
      loading: Math.round(loading),
      commission: Math.round(commission),
      marketFee: Math.round(marketFee),
      spoilage: Math.round(spoilage),
      total: Math.round(total),
    },
    grossValue: Math.round(grossValue),
    netValue: Math.round(netValue),
    netPerQuintal: q > 0 ? Math.round(netValue / q) : 0,
    localNetValue: Math.round(localNetValue),
    advantage: Math.round(advantage),
    recommendation,
    breakEvenPrice: Math.round(breakEvenPrice),
    spoilagePct: round(spoilagePct * 100, 2),
  };
}

function formatShort(v: number): string {
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}
