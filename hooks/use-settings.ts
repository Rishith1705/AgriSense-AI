"use client";

import { useCallback, useMemo } from "react";
import { useLocalStorage } from "./use-local-storage";

export interface AppSettings {
  defaultCommodity: string;
  defaultState: string;
  defaultLocationId: string;
  defaultCropId: string;
  watchlist: string[];
  vehicleId: string;
  quantityQuintals: number;
  loadingCostPerQuintal: number;
  commissionPct: number;
  marketFeePct: number;
  historyDays: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultCommodity: "Onion",
  defaultState: "",
  defaultLocationId: "lasalgaon",
  defaultCropId: "onion",
  watchlist: ["Onion", "Tomato", "Potato", "Wheat", "Soyabean", "Cotton"],
  vehicleId: "medium",
  quantityQuintals: 50,
  loadingCostPerQuintal: 15,
  commissionPct: 2,
  marketFeePct: 1,
  historyDays: 90,
};

const EMPTY: Partial<AppSettings> = {};

export function useSettings() {
  const [stored, setStored, clear] = useLocalStorage<Partial<AppSettings>>("agrisense:settings", EMPTY);
  const settings = useMemo<AppSettings>(() => ({ ...DEFAULT_SETTINGS, ...stored }), [stored]);

  const update = useCallback((patch: Partial<AppSettings>) => setStored({ ...stored, ...patch }), [stored, setStored]);

  return { settings, update, reset: clear };
}
