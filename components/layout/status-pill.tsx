"use client";

import Link from "next/link";
import { useStatus } from "@/hooks/use-status";
import { cn } from "@/lib/utils";

/** Shows whether the app is serving live market data or demonstration data. */
export function StatusPill() {
  const { data } = useStatus();
  if (!data) return <span className="h-7 w-24 animate-pulse rounded-full bg-muted" aria-hidden />;
  const live = data.mode === "live";
  return (
    <Link
      href="/settings"
      title={live ? "Live market data from data.gov.in" : "No market API key configured: showing demonstration data"}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
        live ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
      )}
    >
      <span className={cn("size-2 rounded-full", live ? "bg-emerald-500" : "bg-amber-500")} aria-hidden />
      {live ? "Live data" : "Demo mode"}
    </Link>
  );
}
