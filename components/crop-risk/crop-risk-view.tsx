"use client";

import { CheckCircle2, CloudRain, Droplets, Leaf, Sun, Thermometer, Wind } from "lucide-react";
import { useMemo, useState } from "react";
import { RiskFactorChart, RiskGauge } from "@/components/charts/risk-charts";
import { WeatherChart } from "@/components/charts/weather-chart";
import { PageHeader } from "@/components/layout/page-header";
import { MapView } from "@/components/maps/map-view";
import { DataTable, type Column } from "@/components/shared/data-table";
import { CropSelect, LocationPicker, marketToLocation } from "@/components/shared/pickers";
import { RiskBadge } from "@/components/shared/risk-badge";
import { DataNotice, SourceBadge } from "@/components/shared/source-badge";
import { StatCard } from "@/components/shared/stat-card";
import { ChartSkeleton, ErrorState, LoadingBlock } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { usePostQuery } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { getCrop } from "@/lib/crops";
import { cn, formatShortDate } from "@/lib/utils";
import type { CropRiskResult, GeoLocation, WeatherDay } from "@/types";

export function CropRiskView() {
  const { settings } = useSettings();
  const [cropOverride, setCrop] = useState<string | null>(null);
  const [locationOverride, setLocation] = useState<GeoLocation | null>(null);
  const cropId = cropOverride ?? settings.defaultCropId;
  const location = locationOverride ?? marketToLocation(settings.defaultLocationId);
  const crop = getCrop(cropId);

  const risk = usePostQuery<CropRiskResult>("/api/risk/crop", { cropId, location });
  const data = risk.data;

  const points = useMemo(
    () => [{ id: location.id, latitude: location.latitude, longitude: location.longitude, label: location.name, detail: crop ? `Monitoring ${crop.name}` : undefined }],
    [location, crop],
  );

  const columns: Column<WeatherDay>[] = [
    { key: "date", header: "Date", accessor: (d) => d.date, render: (d) => <span className="font-medium">{formatShortDate(d.date)}</span> },
    { key: "type", header: "Type", accessor: (d) => (d.observed ? "Observed" : "Forecast"), render: (d) => <Badge variant={d.observed ? "secondary" : "info"}>{d.observed ? "Observed" : "Forecast"}</Badge> },
    {
      key: "max",
      header: "Max °C",
      accessor: (d) => d.tempMax,
      render: (d) => <span className={cn(crop && d.tempMax >= crop.heatStress && "font-semibold text-red-600")}>{d.tempMax.toFixed(1)}</span>,
      align: "right",
    },
    {
      key: "min",
      header: "Min °C",
      accessor: (d) => d.tempMin,
      render: (d) => <span className={cn(crop && d.tempMin <= crop.coldStress && "font-semibold text-sky-700")}>{d.tempMin.toFixed(1)}</span>,
      align: "right",
    },
    { key: "rain", header: "Rain mm", accessor: (d) => d.precipitation, render: (d) => d.precipitation.toFixed(1), align: "right" },
    { key: "prob", header: "Rain %", accessor: (d) => d.precipitationProbability ?? -1, render: (d) => (d.precipitationProbability === null ? "—" : `${d.precipitationProbability}%`), align: "right" },
    { key: "wind", header: "Wind km/h", accessor: (d) => d.windSpeedMax, render: (d) => d.windSpeedMax.toFixed(0), align: "right" },
    { key: "rh", header: "Humidity", accessor: (d) => d.humidityMean ?? -1, render: (d) => (d.humidityMean === null ? "—" : `${Math.round(d.humidityMean)}%`), align: "right" },
  ];

  const weeklyNeed = crop?.weeklyWaterNeed ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Crop Risk Intelligence"
        description="Weather monitoring, rainfall and temperature analysis, crop-specific risk assessment and preventive recommendations."
        actions={data && <SourceBadge source={data.weather.source} label="Weather" />}
      />

      <Card className="py-4">
        <CardContent className="grid gap-4 md:grid-cols-2">
          <CropSelect value={cropId} onChange={setCrop} />
          <LocationPicker label="Field location" value={location} onChange={setLocation} />
        </CardContent>
      </Card>

      {risk.error && <ErrorState message={risk.error} onRetry={risk.reload} />}
      {risk.loading && !data && <LoadingBlock label="Fetching weather and assessing risk…" className="min-h-60 rounded-xl border bg-card" />}
      {data?.weather.notice && <DataNotice source={data.weather.source} notice={data.weather.notice} />}

      {data && (
        <div className={cn("flex flex-col gap-6 transition-opacity", risk.loading && "opacity-60")}>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Crop risk score</CardTitle>
                <CardDescription>
                  {data.crop} at {data.location}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3">
                <RiskGauge score={data.score} label="Weather-driven crop risk" />
                <RiskBadge level={data.level} score={data.score} />
                {data.weather.current && (
                  <p className="text-center text-sm text-muted-foreground">
                    Now: {data.weather.current.description}, {data.weather.current.temperature.toFixed(1)}°C, {data.weather.current.humidity}% humidity
                  </p>
                )}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Risk factors</CardTitle>
                <CardDescription>Each factor is scored 0–100 against {data.crop} thresholds.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <RiskFactorChart factors={data.factors} />
                <ul className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                  {data.factors.map((f) => (
                    <li key={f.key}>
                      <span className="font-medium text-foreground">{f.label}:</span> {f.detail}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Rain, last 7 days" value={`${data.summary.pastRainMm} mm`} icon={Droplets} sub={`Crop needs ~${weeklyNeed} mm/week`} />
            <StatCard label="Rain forecast, 7 days" value={`${data.summary.forecastRainMm} mm`} icon={CloudRain} tone={crop && data.summary.forecastRainMm > weeklyNeed * 3 ? "warning" : "default"} />
            <StatCard label="Avg max temp (forecast)" value={`${data.summary.avgMaxTemp}°C`} icon={Sun} tone={crop && data.summary.avgMaxTemp >= crop.heatStress ? "danger" : "default"} sub={crop ? `Optimal ${crop.optimalTemp[0]}–${crop.optimalTemp[1]}°C` : undefined} />
            <StatCard label="Avg min temp (forecast)" value={`${data.summary.avgMinTemp}°C`} icon={Thermometer} tone={crop && data.summary.avgMinTemp <= crop.coldStress ? "warning" : "default"} />
            <StatCard label="Peak wind" value={`${data.summary.maxWind} km/h`} icon={Wind} tone={crop && data.summary.maxWind >= crop.windDamage ? "danger" : "default"} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Temperature &amp; rainfall monitoring</CardTitle>
              <CardDescription>7 days observed and 7 days forecast.</CardDescription>
            </CardHeader>
            <CardContent>{risk.loading && !data ? <ChartSkeleton /> : <WeatherChart days={data.weather.days} />}</CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Leaf className="size-5 text-primary" /> Preventive recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2.5">
                  {data.recommendations.map((r) => (
                    <li key={r} className="flex gap-2.5 text-sm leading-relaxed">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> {r}
                    </li>
                  ))}
                </ul>
                {data.alerts.length > 0 && (
                  <div className="mt-4 flex flex-col gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Weather alerts</p>
                    {data.alerts.map((a) => (
                      <p key={a.id} className={cn("rounded-md border p-2 text-sm", a.severity === "danger" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50")}>
                        <span className="font-semibold">{a.title}</span> · {formatShortDate(a.date)} — {a.message}
                      </p>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Rainfall analysis</CardTitle>
                <CardDescription>Rainfall compared with the crop&apos;s approximate water requirement.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {[
                  { label: "Last 7 days (observed)", value: data.summary.pastRainMm },
                  { label: "Next 7 days (forecast)", value: data.summary.forecastRainMm },
                ].map((r) => (
                  <div key={r.label}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{r.label}</span>
                      <span className="font-medium tabular-nums">
                        {r.value} / {weeklyNeed} mm ({weeklyNeed ? Math.round((r.value / weeklyNeed) * 100) : 0}%)
                      </span>
                    </div>
                    <Progress
                      value={weeklyNeed ? (r.value / weeklyNeed) * 100 : 0}
                      label={r.label}
                      indicatorClassName={r.value > weeklyNeed * 2 ? "bg-amber-500" : r.value < weeklyNeed * 0.5 ? "bg-sky-500" : "bg-primary"}
                    />
                  </div>
                ))}
                {crop && (
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-muted/60 p-3 text-sm">
                    <dt className="text-muted-foreground">Season</dt>
                    <dd>{crop.season}</dd>
                    <dt className="text-muted-foreground">Optimal temperature</dt>
                    <dd>
                      {crop.optimalTemp[0]}–{crop.optimalTemp[1]}°C
                    </dd>
                    <dt className="text-muted-foreground">Heat / cold stress</dt>
                    <dd>
                      ≥{crop.heatStress}°C / ≤{crop.coldStress}°C
                    </dd>
                    <dt className="text-muted-foreground">Damaging daily rain</dt>
                    <dd>≥{crop.excessRainDaily} mm</dd>
                  </dl>
                )}
                <p className="text-xs text-muted-foreground">Thresholds are general agronomic guidance. Follow local KVK / IMD agro-advisories for your district.</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader>
                <CardTitle>Daily weather</CardTitle>
              </CardHeader>
              <CardContent>
                <DataTable rows={data.weather.days} columns={columns} rowKey={(d) => d.date} searchable={false} pageSize={14} initialSort={{ key: "date", dir: "asc" }} />
              </CardContent>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Location</CardTitle>
                <CardDescription>
                  {location.name} ({location.latitude.toFixed(3)}, {location.longitude.toFixed(3)})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MapView points={points} height={380} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
