import { z } from "zod";
import { CROPS } from "./crops";
import { VEHICLES } from "./logistics";

const text = (max: number) => z.string().trim().min(1, "is required").max(max, `must be at most ${max} characters`);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const commoditySchema = text(80);

export const pricesQuerySchema = z.object({
  commodity: commoditySchema,
  state: optionalText(80),
  district: optionalText(80),
  market: optionalText(80),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
});

export const historyQuerySchema = z.object({
  commodity: commoditySchema,
  state: optionalText(80),
  market: optionalText(80),
  days: z.coerce.number().int().min(7).max(365).default(90),
});

export const summaryQuerySchema = z.object({
  commodities: z
    .string()
    .trim()
    .min(1)
    .max(600)
    .transform((s) => s.split(",").map((c) => c.trim()).filter(Boolean).slice(0, 8)),
  state: optionalText(80),
});

export const coordinatesSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

export const geocodeQuerySchema = z.object({
  q: z.string().trim().min(2, "must be at least 2 characters").max(80),
});

export const locationSchema = z.object({
  id: z.string().trim().max(120).default("custom"),
  name: text(120),
  district: optionalText(120),
  state: optionalText(120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const cropIds = CROPS.map((c) => c.id) as [string, ...string[]];
const vehicleIds = VEHICLES.map((v) => v.id) as [string, ...string[]];

export const cropRiskBodySchema = z.object({
  cropId: z.enum(cropIds),
  location: locationSchema,
});

export const logisticsBodySchema = z
  .object({
    source: locationSchema,
    destination: locationSchema,
    commodity: commoditySchema,
    quantityQuintals: z.number().positive("must be greater than 0").max(100000),
    vehicleId: z.enum(vehicleIds),
    destinationPrice: z.number().positive("must be greater than 0").max(1_000_000),
    localPrice: z.number().min(0).max(1_000_000).default(0),
    ratePerKmOverride: z.number().min(0).max(1000).optional(),
    loadingCostPerQuintal: z.number().min(0).max(10000).default(15),
    commissionPct: z.number().min(0).max(20).default(2),
    marketFeePct: z.number().min(0).max(10).default(1),
    returnTrip: z.boolean().default(false),
  })
  .refine(
    (v) => v.source.latitude !== v.destination.latitude || v.source.longitude !== v.destination.longitude,
    { message: "Source and destination must be different", path: ["destination"] },
  );

export const combinedRiskBodySchema = z.object({
  commodity: commoditySchema,
  cropId: z.enum(cropIds),
  location: locationSchema,
  state: optionalText(80),
  destination: locationSchema.optional(),
  quantityQuintals: z.number().positive().max(100000).default(50),
  vehicleId: z.enum(vehicleIds).default("medium"),
  weights: z
    .object({
      market: z.number().min(0).max(1),
      weather: z.number().min(0).max(1),
      logistics: z.number().min(0).max(1),
    })
    .refine((w) => w.market + w.weather + w.logistics > 0, "At least one weight must be positive")
    .optional(),
  save: z.boolean().default(false),
});

export const aiInsightsBodySchema = z.object({
  commodity: commoditySchema,
  state: optionalText(80),
  days: z.number().int().min(14).max(365).default(90),
});

export const reportQuerySchema = z.object({
  type: z.enum(["prices", "comparison", "history"]),
  commodity: commoditySchema,
  state: optionalText(80),
  market: optionalText(80),
  days: z.coerce.number().int().min(7).max(365).default(90),
});

export function formatZodError(error: z.ZodError): string[] {
  return error.issues.map((i) => {
    const path = i.path.join(".");
    return path ? `${path}: ${i.message}` : i.message;
  });
}
