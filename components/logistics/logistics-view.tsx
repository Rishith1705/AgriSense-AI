"use client";

import { ArrowLeftRight, Calculator, Clock, IndianRupee, Route, Scale, Truck } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { CostBreakdownChart, RiskFactorChart } from "@/components/charts/risk-charts";
import { PageHeader } from "@/components/layout/page-header";
import { MapView } from "@/components/maps/map-view";
import { CommoditySelect, Field, LocationPicker, marketToLocation } from "@/components/shared/pickers";
import { RiskBadge } from "@/components/shared/risk-badge";
import { SourceBadge } from "@/components/shared/source-badge";
import { StatCard } from "@/components/shared/stat-card";
import { ErrorState } from "@/components/shared/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/misc";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useApi, useMutation } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { commodityLabel } from "@/lib/catalog";
import { qs } from "@/lib/fetcher";
import { VEHICLES, getVehicle } from "@/lib/logistics";
import { formatINR } from "@/lib/utils";
import type { GeoLocation, LogisticsInput, LogisticsResult, PricesResponse, RiskComponent } from "@/types";

type LogisticsResponse = LogisticsResult & { risk: RiskComponent };

function priceAt(prices: PricesResponse | null, loc: GeoLocation): number | null {
  if (!prices?.records.length) return null;
  const n = loc.name.toLowerCase();
  const match = prices.records.filter((r) => r.market.toLowerCase() === n);
  const list = match.length ? match : [];
  if (!list.length) return null;
  return Math.round(list.reduce((a, r) => a + r.modalPrice, 0) / list.length);
}

function NumberField({ label, value, onChange, min = 0, step = 1, suffix, hint }: { label: string; value: string; onChange: (v: string) => void; min?: number; step?: number; suffix?: string; hint?: string }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="relative">
        <Input id={id} type="number" inputMode="decimal" min={min} step={step} value={value} onChange={(e) => onChange(e.target.value)} className={suffix ? "pr-14" : undefined} />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>}
      </div>
    </Field>
  );
}

export function LogisticsView() {
  const { settings } = useSettings();
  const vehicleId = useId();
  const [source, setSource] = useState<GeoLocation>(() => marketToLocation("nashik"));
  const [destination, setDestination] = useState<GeoLocation>(() => marketToLocation("azadpur"));
  const [commodityOverride, setCommodity] = useState<string | null>(null);
  const commodity = commodityOverride ?? settings.defaultCommodity;
  const [form, setForm] = useState<Record<string, string | null>>({});
  const [vehicleOverride, setVehicle] = useState<string | null>(null);
  const [returnTrip, setReturnTrip] = useState(false);
  const vehicle = vehicleOverride ?? settings.vehicleId;

  const prices = useApi<PricesResponse>(`/api/market/prices${qs({ commodity, limit: 1000 })}`);
  const avgPrice = prices.data?.records.length ? Math.round(prices.data.records.reduce((a, r) => a + r.modalPrice, 0) / prices.data.records.length) : null;
  const suggestedDest = priceAt(prices.data, destination) ?? avgPrice;
  const suggestedLocal = priceAt(prices.data, source);

  const v = (key: string, fallback: number | null) => form[key] ?? (fallback === null ? "" : String(fallback));
  const values = {
    quantity: v("quantity", settings.quantityQuintals),
    destPrice: v("destPrice", suggestedDest),
    localPrice: v("localPrice", suggestedLocal ?? (avgPrice ? Math.round(avgPrice * 0.92) : null)),
    rate: v("rate", getVehicle(vehicle).ratePerKm),
    loading: v("loading", settings.loadingCostPerQuintal),
    commission: v("commission", settings.commissionPct),
    fee: v("fee", settings.marketFeePct),
  };
  const set = (key: string) => (val: string) => setForm((f) => ({ ...f, [key]: val }));

  const { data, error, loading, run } = useMutation<LogisticsInput, LogisticsResponse>("/api/logistics");

  function calculate() {
    run({
      source,
      destination,
      commodity,
      quantityQuintals: Number(values.quantity),
      vehicleId: vehicle,
      destinationPrice: Number(values.destPrice),
      localPrice: Number(values.localPrice) || 0,
      ratePerKmOverride: Number(values.rate) || undefined,
      loadingCostPerQuintal: Number(values.loading) || 0,
      commissionPct: Number(values.commission) || 0,
      marketFeePct: Number(values.fee) || 0,
      returnTrip,
    });
  }

  const points = useMemo(
    () => [
      { id: "src", latitude: source.latitude, longitude: source.longitude, label: `Source: ${source.name}`, color: "#2563eb" },
      { id: "dst", latitude: destination.latitude, longitude: destination.longitude, label: `Destination: ${destination.name}`, color: "#16a34a" },
    ],
    [source, destination],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Logistics Intelligence"
        description="Estimate distance, transport cost and net selling value, and compare transporting to a distant mandi against selling locally."
        actions={data && <SourceBadge source={data.distanceSource} />}
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Shipment details</CardTitle>
            <CardDescription>Prices are pre-filled from market data for {commodityLabel(commodity)}; adjust any value.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <LocationPicker label="Source (farm / local mandi)" value={source} onChange={setSource} />
            <div className="flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSource(destination);
                  setDestination(source);
                  setForm((f) => ({ ...f, destPrice: null, localPrice: null }));
                }}
              >
                <ArrowLeftRight /> Swap
              </Button>
            </div>
            <LocationPicker
              label="Destination mandi"
              value={destination}
              onChange={(l) => {
                setDestination(l);
                setForm((f) => ({ ...f, destPrice: null }));
              }}
            />
            <CommoditySelect
              value={commodity}
              onChange={(c) => {
                setCommodity(c);
                setForm((f) => ({ ...f, destPrice: null, localPrice: null }));
              }}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label="Quantity" value={values.quantity} onChange={set("quantity")} suffix="quintal" step={1} />
              <Field label="Vehicle" htmlFor={vehicleId}>
                <Select
                  id={vehicleId}
                  value={vehicle}
                  onChange={(e) => {
                    setVehicle(e.target.value);
                    setForm((f) => ({ ...f, rate: null }));
                  }}
                  options={VEHICLES.map((x) => ({ value: x.id, label: `${x.label} · ${x.capacityQuintals} q` }))}
                />
              </Field>
              <NumberField label="Destination price" value={values.destPrice} onChange={set("destPrice")} suffix="₹/q" hint={suggestedDest ? `Market data: ${formatINR(suggestedDest)}/q` : undefined} />
              <NumberField label="Local sale price" value={values.localPrice} onChange={set("localPrice")} suffix="₹/q" hint="For the sell-locally comparison" />
              <NumberField label="Freight rate" value={values.rate} onChange={set("rate")} suffix="₹/km" />
              <NumberField label="Loading + unloading" value={values.loading} onChange={set("loading")} suffix="₹/q" />
              <NumberField label="Commission" value={values.commission} onChange={set("commission")} suffix="%" step={0.5} />
              <NumberField label="Market fee" value={values.fee} onChange={set("fee")} suffix="%" step={0.5} />
            </div>
            <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
              <span>
                <span className="font-medium">Charge return trip</span>
                <span className="block text-xs text-muted-foreground">Adds 50% to freight for an empty return journey</span>
              </span>
              <Switch checked={returnTrip} onCheckedChange={setReturnTrip} label="Charge return trip" />
            </label>
            {prices.data?.source === "demo" && (
              <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">Suggested prices come from demonstration data. Enter your actual quotes for real decisions.</p>
            )}
            <Button onClick={calculate} disabled={loading} size="lg">
              <Calculator /> {loading ? "Calculating…" : "Calculate"}
            </Button>
            {error && <ErrorState message={error} />}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 xl:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>Route map</CardTitle>
              <CardDescription>
                {source.name} → {destination.name}
                {data ? ` · ${data.distanceKm} km` : ""}
                {data?.distanceSource === "estimate" ? " (straight-line × 1.3 road factor; dashed line is indicative)" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MapView points={points} route={data?.route} height={340} />
            </CardContent>
          </Card>

          {!data && !loading && (
            <Alert variant="info">
              <Truck />
              <AlertTitle>Ready to calculate</AlertTitle>
              <AlertDescription>
                <p>Review the shipment details and press Calculate to see the distance, costs and net selling value.</p>
              </AlertDescription>
            </Alert>
          )}

          {data && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard label="Distance" value={`${data.distanceKm} km`} icon={Route} sub={`~${data.durationHours} h transit`} />
                <StatCard label="Transport cost" value={formatINR(data.costs.transport)} icon={Truck} sub={`${data.trips} trip${data.trips > 1 ? "s" : ""} · ${data.vehicle.label}`} />
                <StatCard label="Net selling value" value={formatINR(data.netValue)} icon={IndianRupee} tone={data.netValue > 0 ? "success" : "danger"} sub={`${formatINR(data.netPerQuintal)} per quintal`} />
                <StatCard
                  label="vs selling locally"
                  value={`${data.advantage >= 0 ? "+" : ""}${formatINR(data.advantage)}`}
                  icon={Scale}
                  tone={data.advantage > 0 ? "success" : "danger"}
                  sub={`Break-even: ${formatINR(data.breakEvenPrice)}/q`}
                />
              </div>

              <Alert variant={data.advantage >= 0 ? "success" : "warning"}>
                <Clock />
                <AlertTitle>Recommendation</AlertTitle>
                <AlertDescription>
                  <p>{data.recommendation}</p>
                </AlertDescription>
              </Alert>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Cost breakdown</CardTitle>
                    <CardDescription>Total costs {formatINR(data.costs.total)} on gross value {formatINR(data.grossValue)}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <CostBreakdownChart
                      items={[
                        { name: "Freight", value: data.costs.transport },
                        { name: "Loading/unloading", value: data.costs.loading },
                        { name: "Commission", value: data.costs.commission },
                        { name: "Market fee", value: data.costs.marketFee },
                        { name: "Transit loss", value: data.costs.spoilage },
                      ]}
                      height={220}
                    />
                    <Table>
                      <TableBody>
                        {[
                          ["Gross value", data.grossValue],
                          ["Freight", -data.costs.transport],
                          ["Loading / unloading", -data.costs.loading],
                          ["Commission", -data.costs.commission],
                          ["Market fee", -data.costs.marketFee],
                          [`Transit loss (${data.spoilagePct}%)`, -data.costs.spoilage],
                          ["Net selling value", data.netValue],
                          ["Net if sold locally", data.localNetValue],
                        ].map(([label, value]) => (
                          <TableRow key={String(label)} className={String(label).startsWith("Net") ? "font-semibold" : undefined}>
                            <TableCell>{label}</TableCell>
                            <TableCell className="text-right tabular-nums">{formatINR(Number(value))}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Logistics risk</CardTitle>
                    <CardDescription>
                      <RiskBadge level={data.risk.level} score={data.risk.score} />
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <RiskFactorChart factors={data.risk.factors} />
                    <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
                      {data.risk.factors.map((f) => (
                        <li key={f.key}>
                          <span className="font-medium text-foreground">{f.label}:</span> {f.detail}
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted-foreground">Freight rates and transit-loss figures are indicative estimates. Use quotes from local transporters for final decisions.</p>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
