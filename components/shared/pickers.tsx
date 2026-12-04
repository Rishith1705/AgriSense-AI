"use client";

import { LocateFixed, MapPin, Search } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useApi } from "@/hooks/use-api";
import { useDebounce } from "@/hooks/use-debounce";
import { COMMODITIES, MARKETS, STATES, commodityLabel, getMarketById } from "@/lib/catalog";
import { CROPS } from "@/lib/crops";
import { qs } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import type { GeoLocation } from "@/types";

const commodityOptions = COMMODITIES.map((c) => ({ value: c.name, label: `${commodityLabel(c.name)} · ${c.category}` }));
const stateOptions = STATES.map((s) => ({ value: s, label: s }));
const cropOptions = CROPS.map((c) => ({ value: c.id, label: `${c.name} (${c.season})` }));

export function Field({ label, htmlFor, children, className, hint }: { label: string; htmlFor?: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function CommoditySelect({ value, onChange, label = "Commodity", className }: { value: string; onChange: (v: string) => void; label?: string; className?: string }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} className={className}>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} options={commodityOptions} />
    </Field>
  );
}

export function StateSelect({
  value,
  onChange,
  label = "State",
  options,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  options?: string[];
  className?: string;
}) {
  const id = useId();
  const opts = options ? options.map((s) => ({ value: s, label: s })) : stateOptions;
  return (
    <Field label={label} htmlFor={id} className={className}>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} options={opts} placeholder="All states" />
    </Field>
  );
}

export function CropSelect({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const id = useId();
  return (
    <Field label="Crop" htmlFor={id} className={className}>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} options={cropOptions} />
    </Field>
  );
}

const marketOptions = MARKETS.map((m) => ({ value: m.id, label: `${m.name} — ${m.state}` }));

export function marketToLocation(id: string): GeoLocation {
  const m = getMarketById(id) ?? MARKETS[0];
  return { id: m.id, name: m.name, district: m.district, state: m.state, latitude: m.latitude, longitude: m.longitude };
}

/**
 * Location picker: choose a listed mandi, search any place in India
 * (Open-Meteo geocoding), or use the browser's current location.
 */
export function LocationPicker({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: GeoLocation;
  onChange: (loc: GeoLocation) => void;
  className?: string;
}) {
  const id = useId();
  const [mode, setMode] = useState<"list" | "search">("list");
  const [query, setQuery] = useState("");
  const [geoError, setGeoError] = useState<string | null>(null);
  const debounced = useDebounce(query.trim(), 400);
  const search = useApi<{ results: GeoLocation[] }>(mode === "search" && debounced.length >= 2 ? `/api/geocode${qs({ q: debounced })}` : null);
  const isPreset = MARKETS.some((m) => m.id === value.id);

  function useMyLocation() {
    setGeoError(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Geolocation is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        onChange({
          id: "my-location",
          name: "My location",
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        }),
      () => setGeoError("Could not get your location. Check browser permissions."),
      { timeout: 10_000 },
    );
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        <div className="flex items-center gap-1 text-xs">
          <button type="button" className={cn("rounded px-1.5 py-0.5", mode === "list" ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:text-foreground")} onClick={() => setMode("list")}>
            Markets
          </button>
          <button type="button" className={cn("rounded px-1.5 py-0.5", mode === "search" ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:text-foreground")} onClick={() => setMode("search")}>
            Search
          </button>
        </div>
      </div>

      {mode === "list" ? (
        <div className="flex gap-2">
          <Select
            id={id}
            className="flex-1"
            value={isPreset ? value.id : ""}
            onChange={(e) => e.target.value && onChange(marketToLocation(e.target.value))}
            options={marketOptions}
            placeholder={isPreset ? undefined : `${value.name} (custom)`}
          />
          <Button variant="outline" size="icon" onClick={useMyLocation} aria-label="Use my current location" title="Use my current location">
            <LocateFixed />
          </Button>
        </div>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input id={id} className="pl-8" placeholder="Search village, town or district…" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          {debounced.length >= 2 && (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-lg">
              {search.loading && <p className="px-2 py-1.5 text-sm text-muted-foreground">Searching…</p>}
              {search.error && <p className="px-2 py-1.5 text-sm text-red-700">{search.error}</p>}
              {!search.loading && !search.error && search.data?.results.length === 0 && <p className="px-2 py-1.5 text-sm text-muted-foreground">No places found.</p>}
              {!search.loading &&
                search.data?.results.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="flex w-full items-start gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      onChange(r);
                      setQuery("");
                      setMode("list");
                    }}
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="font-medium">{r.name}</span>
                      <span className="block text-xs text-muted-foreground">{[r.district, r.state].filter(Boolean).join(", ")}</span>
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
      <p className="truncate text-xs text-muted-foreground">
        {value.name}
        {value.state ? `, ${value.state}` : ""} · {value.latitude.toFixed(3)}, {value.longitude.toFixed(3)}
      </p>
      {geoError && <p className="text-xs text-red-700">{geoError}</p>}
    </div>
  );
}
