"use client";

import { CheckCircle2, CloudSunRain, Save, ShieldAlert, Store, Truck } from "lucide-react";
import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_PROPS, GRID_PROPS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";
import { RiskFactorChart, RiskGauge, RiskRadar } from "@/components/charts/risk-charts";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { CommoditySelect, CropSelect, Field, LocationPicker, StateSelect, marketToLocation } from "@/components/shared/pickers";
import { RiskBadge, riskColor } from "@/components/shared/risk-badge";
import { DataNotice, SourceBadge } from "@/components/shared/source-badge";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/misc";
import { Select } from "@/components/ui/select";
import { useApi, useMutation } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { useStatus } from "@/hooks/use-status";
import { MARKETS, commodityLabel } from "@/lib/catalog";
import { cropForCommodity } from "@/lib/crops";
import { VEHICLES } from "@/lib/logistics";
import { formatDate } from "@/lib/utils";
import type { CombinedRiskResult, GeoLocation, RiskComponent } from "@/types";

interface StoredAssessment {
  id: string;
  created_at: string;
  commodity: string;
  crop: string;
  location: string;
  market_risk: number;
  weather_risk: number;
  logistics_risk: number;
  combined_score: number;
  risk_level: string;
}

const COMPONENTS = [
  { key: "market", label: "Market risk", icon: Store },
  { key: "weather", label: "Weather risk", icon: CloudSunRain },
  { key: "logistics", label: "Logistics risk", icon: Truck },
] as const;

export function RiskAnalyticsView() {
  const { settings } = useSettings();
  const status = useStatus();
  const ids = { dest: useId(), qty: useId(), vehicle: useId() };
  const [commodityOverride, setCommodityOverride] = useState<string | null>(null);
  const [cropOverride, setCrop] = useState<string | null>(null);
  const [locationOverride, setLocation] = useState<GeoLocation | null>(null);
  const [stateOverride, setState] = useState<string | null>(null);
  const [destId, setDestId] = useState("");
  const [quantity, setQuantity] = useState(String(settings.quantityQuintals));
  const [vehicle, setVehicle] = useState(settings.vehicleId);
  const [weights, setWeights] = useState({ market: 40, weather: 35, logistics: 25 });
  const [save, setSave] = useState(false);

  const commodity = commodityOverride ?? settings.defaultCommodity;
  const cropId = cropOverride ?? cropForCommodity(commodity)?.id ?? settings.defaultCropId;
  const location = locationOverride ?? marketToLocation(settings.defaultLocationId);
  const state = stateOverride ?? settings.defaultState;
  const supabaseEnabled = Boolean(status.data?.integrations.supabase);

  const { data, error, loading, run } = useMutation<unknown, CombinedRiskResult>("/api/risk/combined");
  const history = useApi<{ enabled: boolean; assessments: StoredAssessment[] }>(supabaseEnabled ? `/api/risk/history?v=${data?.savedId ?? ""}` : null);

  const totalWeight = weights.market + weights.weather + weights.logistics;

  function assess() {
    run({
      commodity,
      cropId,
      location,
      state: state || undefined,
      destination: destId ? marketToLocation(destId) : undefined,
      quantityQuintals: Number(quantity) || 50,
      vehicleId: vehicle,
      weights: totalWeight > 0 ? { market: weights.market / totalWeight, weather: weights.weather / totalWeight, logistics: weights.logistics / totalWeight } : undefined,
      save: save && supabaseEnabled,
    });
  }

  const contribution = data
    ? COMPONENTS.map((c) => {
        const comp = data[c.key] as RiskComponent;
        const w = data.weights[c.key];
        const total = data.weights.market + data.weights.weather + data.weights.logistics;
        return { name: c.label.replace(" risk", ""), score: comp.score, contribution: Math.round((comp.score * w) / total) };
      })
    : [];

  const historyColumns: Column<StoredAssessment>[] = [
    { key: "date", header: "Date", accessor: (r) => r.created_at, render: (r) => formatDate(r.created_at) },
    { key: "commodity", header: "Commodity", accessor: (r) => r.commodity, render: (r) => commodityLabel(r.commodity) },
    { key: "location", header: "Location", accessor: (r) => r.location },
    { key: "market", header: "Market", accessor: (r) => r.market_risk, align: "right" },
    { key: "weather", header: "Weather", accessor: (r) => r.weather_risk, align: "right" },
    { key: "logistics", header: "Logistics", accessor: (r) => r.logistics_risk, align: "right" },
    { key: "score", header: "Combined", accessor: (r) => r.combined_score, render: (r) => <span className="font-semibold" style={{ color: riskColor(r.combined_score) }}>{r.combined_score}</span>, align: "right" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Risk Analytics"
        description="Market, weather and logistics risk combined into one weighted score, with a factor-level breakdown."
        actions={
          data && (
            <>
              <SourceBadge source={data.sources.prices} label="Prices" />
              <SourceBadge source={data.sources.weather} label="Weather" />
            </>
          )
        }
      />

      <Card className="py-4">
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CommoditySelect
              value={commodity}
              onChange={(c) => {
                setCommodityOverride(c);
                setCrop(null);
              }}
            />
            <CropSelect value={cropId} onChange={setCrop} />
            <LocationPicker label="Farm location" value={location} onChange={setLocation} />
            <StateSelect value={state} onChange={setState} label="Market region" />
            <Field label="Destination market" htmlFor={ids.dest} hint="Auto picks the best-priced listed market">
              <Select id={ids.dest} value={destId} onChange={(e) => setDestId(e.target.value)} options={MARKETS.map((m) => ({ value: m.id, label: `${m.name} — ${m.state}` }))} placeholder="Auto (best price)" />
            </Field>
            <Field label="Quantity (quintal)" htmlFor={ids.qty}>
              <Input id={ids.qty} type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </Field>
            <Field label="Vehicle" htmlFor={ids.vehicle}>
              <Select id={ids.vehicle} value={vehicle} onChange={(e) => setVehicle(e.target.value)} options={VEHICLES.map((v) => ({ value: v.id, label: v.label }))} />
            </Field>
          </div>

          <div className="grid gap-4 rounded-lg border bg-muted/40 p-4 md:grid-cols-3">
            {COMPONENTS.map((c) => (
              <label key={c.key} className="flex flex-col gap-1.5 text-sm">
                <span className="flex justify-between font-medium">
                  {c.label} weight
                  <span className="tabular-nums text-muted-foreground">{totalWeight ? Math.round((weights[c.key] / totalWeight) * 100) : 0}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={weights[c.key]}
                  onChange={(e) => setWeights((w) => ({ ...w, [c.key]: Number(e.target.value) }))}
                  className="accent-[var(--primary)]"
                  aria-label={`${c.label} weight`}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={save && supabaseEnabled} onCheckedChange={setSave} label="Save assessment" />
              <span className={supabaseEnabled ? "" : "text-muted-foreground"}>
                Save to history {supabaseEnabled ? "" : "(requires Supabase)"}
              </span>
            </label>
            <Button onClick={assess} disabled={loading || totalWeight === 0} size="lg">
              <ShieldAlert /> {loading ? "Assessing…" : "Run risk assessment"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && <ErrorState message={error} onRetry={assess} />}
      {loading && <LoadingBlock label="Combining market, weather and logistics data…" className="min-h-60 rounded-xl border bg-card" />}
      {!loading && !data && !error && (
        <EmptyState icon={ShieldAlert} title="No assessment yet" description="Set the inputs above and run a risk assessment to see the combined score and breakdown." className="min-h-60 bg-card" />
      )}

      {!loading && data && (
        <>
          {(data.sources.prices === "demo" || data.sources.history === "demo") && (
            <DataNotice source="demo" notice="The market-risk component uses demonstration price data, so the combined score is illustrative only." />
          )}
          {data.savedId && <p className="text-sm text-emerald-700">Assessment saved to Supabase.</p>}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Combined risk score</CardTitle>
                <CardDescription>
                  {commodityLabel(data.inputs.commodity)} · {data.inputs.crop} · {data.inputs.location}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3">
                <RiskGauge score={data.score} size={220} />
                <RiskBadge level={data.level} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Risk profile</CardTitle>
                <CardDescription>Component scores (0–100)</CardDescription>
              </CardHeader>
              <CardContent>
                <RiskRadar market={data.market.score} weather={data.weather.score} logistics={data.logistics.score} height={250} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Score breakdown</CardTitle>
                <CardDescription>Raw score vs weighted contribution to the total</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={contribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid {...GRID_PROPS} />
                    <XAxis dataKey="name" {...AXIS_PROPS} />
                    <YAxis domain={[0, 100]} {...AXIS_PROPS} />
                    <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: "#f0f7f2" }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="score" name="Score" fill="#86c79b" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="contribution" name="Weighted contribution" fill="#15803d" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {COMPONENTS.map((c) => {
              const comp = data[c.key] as RiskComponent;
              return (
                <Card key={c.key}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <c.icon className="size-5 text-primary" /> {c.label}
                    </CardTitle>
                    <CardDescription>
                      <RiskBadge level={comp.level} score={comp.score} /> · weight {Math.round(data.weights[c.key] * 100)}%
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <RiskFactorChart factors={comp.factors.filter((f) => f.key !== "destination")} />
                    <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
                      {comp.factors.map((f) => (
                        <li key={f.key}>
                          <span className="font-medium text-foreground">{f.label}:</span> {f.detail}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recommended actions</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-2.5 md:grid-cols-2">
                {data.recommendations.map((r) => (
                  <li key={r} className="flex gap-2.5 text-sm leading-relaxed">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> {r}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}

      {supabaseEnabled && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Save className="size-5 text-primary" /> Saved assessments
            </CardTitle>
            <CardDescription>Stored in Supabase</CardDescription>
          </CardHeader>
          <CardContent>
            {history.error ? (
              <ErrorState message={history.error} onRetry={history.reload} />
            ) : (
              <DataTable rows={history.data?.assessments ?? []} columns={historyColumns} rowKey={(r) => r.id} pageSize={8} emptyMessage="No saved assessments yet." />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
