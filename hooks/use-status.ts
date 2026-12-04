"use client";

import type { IntegrationStatus } from "@/types";
import { useApi } from "./use-api";

export function useStatus() {
  return useApi<IntegrationStatus>("/api/status");
}
