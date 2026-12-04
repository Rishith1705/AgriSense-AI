"use client";

import { AlertTriangle, CloudRain, Droplets, Gauge, Store, Thermometer, TrendingUp, Wind } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PriceTrendChart, Sparkline } from "@/components/charts/price-charts";
import { RiskFactorChart, RiskGauge } from "@/components/charts/risk-charts";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { CropSelect, LocationPicker, StateSelect, marketToLocation } from "@/components/shared/pickers";
import { RiskBadge } from "@/components/shared/risk-badge";
import { DataNotice, SourceBadge } from "@/components/shared/source-badge";
import { ChangeIndicator, StatCard } from "@/components/shared/stat-card";
import { ChartSkeleton, ErrorState, LoadingBlock } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { Tabs } from "@/components/ui/tabs";
import { useApi, usePostQuery } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { computeStats, volatilityLevel } from "@/lib/analytics";
import { commodityLabel } from "@/lib/catalog";
import { qs } from "@/lib/fetcher";
import { cn, formatINR, formatShortDate } from "@/lib/utils";
import type { CommoditySummary, CropRiskResult, GeoLocation, MarketSummaryResponse, WeatherAlert, WeatherData } from "@/types";

type WeatherResponse = WeatherData & { alerts: WeatherAlert[] };

export function DashboardView() {
  const { settings } = useSettings();
  const [stateOverride, setStateOverride] = useState<string | null>(null);
  const [locationOverride, setLocationOverride] = useState<GeoLocation | null>(null);
  const [cropOverride, setCropOverride] = useState<string | null>(null);
  const [trendMode, setTrendMode] = useState<"price" | "change">("change");

  const state = stateOverride ?? settings.defaultState;
  const location = locationOverride ?? marketToLocation(settings.defaultLocationId);
  const cropId = cropOverride ?? settings.defaultCropId;

  const summary = useApi<MarketSummaryResponse>(`/api/market/summary${qs({ commodities: settings.watchlist.join(","), state })}`);
  const weather = useApi<WeatherResponse>(`/api/weather${qs({ lat: location.latitude, lon: location.longitude })}`);
  const cropRisk = usePostQuery<CropRiskResult>("/api/risk/crop", { cropId, location });

  const summaries = useMemo(() => summary.data?.summaries ?? [], [summary.data]);
  const volatility = useMemo(
    () =>
      summaries.map((s) => {
        const st = computeStats(s.trend.map((t) => ({ date: t.date, value: t.price })));
        return { commodity: s.commodity, level: volatilityLevel(st.volatility), pct: st.volatility * 100 };
      }),
    [summaries],
  );

  const totalMarkets = summaries.reduce((a, s) => a + s.marketCount, 0);
  const changes = summaries.map((s) => s.changePct7d).filter((c): c is number => c !== null);
  const avgChange = changes.length ? changes.reduce((a, b) => a + b, 0) / changes.length : null;
  const topMover = [...summaries].filter((s) => s.changePct7d !== null).sort((a, b) => Math.abs(b.changePct7d!) - Math.abs(a.changePct7d!))[0];
  const alerts = weather.data?.alerts ?? [];

  const columns: Column<CommoditySummary>[] = [
    { key: "commodity", header: "Commodity", accessor: (r) => r.commodity, render: (r) => <span className="font-medium">{commodityLabel(r.commodity)}</span> },
    { key: "avg", header: "Avg modal", accessor: (r) => r.avgModalPrice, render: (r) => formatINR(r.avgModalPrice), align: "right" },
    { key: "min", header: "Min", accessor: (r) => r.minPrice, render: (r) => formatINR(r.minPrice), align: "right" },
    { key: "max", header: "Max", accessor: (r) => r.maxPrice, render: (r) => formatINR(r.maxPrice), align: "right" },
    { key: "markets", header: "Markets", accessor: (r) => r.marketCount, align: "right" },
    {
      key: "change",
      header: "7-day",
      accessor: (r) => r.changePct7d ?? 0,
      render: (r) => (r.changePct7d === null ? "—" : <ChangeIndicator value={r.changePct7d} />),
      align: "right",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard"
        description="Commodity prices, market statistics, price trends, weather alerts and overall risk for your watchlist."
        actions={
          <>
            {summary.data && <SourceBadge source={summary.data.priceSource} label="Prices" />}
            {summary.data && <SourceBadge source={summary.data.historySource} label="Trends" />}
            {weather.data && <SourceBadge source={weather.data.source} label="Weather" />}
          </>
        }
      />

      <Card className="py-4">
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StateSelect value={state} onChange={setStateOverride} label="Market region" />
          <LocationPicker label="Farm / weather location" value={location} onChange={setLocationOverride} />
          <CropSelect value={cropId} onChange={setCropOverride} />
        </CardContent>
      </Card>

      {summary.data && summary.data.priceSource === "demo" && (
        <DataNotice source="demo" notice={summary.data.notice ?? "Prices on this page are demonstration data, not real market prices."} />
      )}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.loading && !summary.data ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px]" />)
        ) : (
          <>
            <StatCard label="Commodities tracked" value={summaries.length} icon={TrendingUp} sub={<Link className="text-primary hover:underline" href="/settings">Edit watchlist</Link>} />
            <StatCard label="Market reports" value={totalMarkets} icon={Store} sub={state ? `in ${state}` : "across all states"} />
            <StatCard
              label="Avg 7-day price change"
              value={avgChange === null ? "—" : `${avgChange > 0 ? "+" : ""}${avgChange.toFixed(1)}%`}
              icon={Gauge}
              tone={avgChange !== null && avgChange < -3 ? "danger" : avgChange !== null && avgChange > 3 ? "success" : "default"}
              sub={topMover ? `Biggest mover: ${commodityLabel(topMover.commodity)} (${topMover.changePct7d! > 0 ? "+" : ""}${topMover.changePct7d!.toFixed(1)}%)` : undefined}
            />
            <StatCard
              label="Weather alerts (7 days)"
              value={weather.loading && !weather.data ? "…" : alerts.length}
              icon={AlertTriangle}
              tone={alerts.some((a) => a.severity === "danger") ? "danger" : alerts.length ? "warning" : "success"}
              sub={location.name}
            />
          </>
        )}
      </div>

      {summary.error && <ErrorState message={summary.error} onRetry={summary.reload} />}

      {/* Commodity price cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summary.loading && !summary.data
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)
          : summaries.map((s) => (
              <Card key={s.commodity} className="gap-2 py-4">
                <CardHeader className="px-4">
                  <CardTitle className="text-base">{commodityLabel(s.commodity)}</CardTitle>
                  <CardDescription>{s.marketCount} market{s.marketCount === 1 ? "" : "s"} reporting</CardDescription>
                  <CardAction>{s.changePct7d !== null && <ChangeIndicator value={s.changePct7d} />}</CardAction>
                </CardHeader>
                <CardContent className="px-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-2xl font-bold tabular-nums">{s.avgModalPrice ? formatINR(s.avgModalPrice) : "—"}</p>
                      <p className="text-xs text-muted-foreground">
                        avg modal / quintal · range {formatINR(s.minPrice)}–{formatINR(s.maxPrice)}
                      </p>
                    </div>
                    <div className="h-10 w-28">
                      <Sparkline data={s.trend} color={(s.changePct7d ?? 0) < 0 ? "#dc2626" : "#16a34a"} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Price trends (30 days)</CardTitle>
            <CardDescription>
              {trendMode === "change" ? "Percentage change from 30 days ago, so commodities at different price levels can be compared." : "Average modal price, ₹ per quintal."}
            </CardDescription>
            <CardAction>
              <Tabs
                ariaLabel="Trend display"
                value={trendMode}
                onValueChange={setTrendMode}
                items={[
                  { value: "change", label: "% change" },
                  { value: "price", label: "₹ price" },
                ]}
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            {summary.loading && !summary.data ? (
              <ChartSkeleton />
            ) : (
              <PriceTrendChart normalize={trendMode === "change"} series={summaries.map((s) => ({ name: s.commodity, data: s.trend }))} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overall risk indicators</CardTitle>
            <CardDescription>Crop weather risk and market volatility</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {cropRisk.loading && !cropRisk.data ? (
              <LoadingBlock label="Assessing crop risk…" />
            ) : cropRisk.error ? (
              <ErrorState message={cropRisk.error} onRetry={cropRisk.reload} />
            ) : cropRisk.data ? (
              <>
                <div className="flex flex-col items-center gap-1">
                  <RiskGauge score={cropRisk.data.score} label={`${cropRisk.data.crop} weather risk`} size={190} />
                  <RiskBadge level={cropRisk.data.level} />
                </div>
                <RiskFactorChart factors={[...cropRisk.data.factors].sort((a, b) => b.score - a.score).slice(0, 3)} height={140} />
              </>
            ) : null}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Market volatility (30 days)</p>
              <div className="flex flex-wrap gap-1.5">
                {volatility.map((v) => (
                  <Badge key={v.commodity} variant={v.level === "Low" ? "success" : v.level === "Moderate" ? "warning" : "danger"} title={`${v.pct.toFixed(1)}% average daily change`}>
                    {commodityLabel(v.commodity)} · {v.level}
                  </Badge>
                ))}
              </div>
            </div>
            <Link href="/risk-analytics" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}>
              Full risk analysis
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Latest commodity prices</CardTitle>
            <CardDescription>Average across reporting markets, ₹ per quintal. Click a column header to sort.</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable rows={summaries} columns={columns} rowKey={(r) => r.commodity} initialSort={{ key: "avg", dir: "desc" }} searchPlaceholder="Filter commodities…" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weather &amp; alerts</CardTitle>
            <CardDescription>{location.name} · next 7 days</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {weather.loading && !weather.data && <LoadingBlock label="Loading weather…" />}
            {weather.error && <ErrorState message={weather.error} onRetry={weather.reload} />}
            {weather.data?.notice && <DataNotice source={weather.data.source} notice={weather.data.notice} />}
            {weather.data?.current && (
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-accent/60 p-3 text-sm">
                <span className="col-span-2 font-medium">{weather.data.current.description}</span>
                <span className="flex items-center gap-1.5"><Thermometer className="size-4 text-orange-600" />{weather.data.current.temperature.toFixed(1)}°C</span>
                <span className="flex items-center gap-1.5"><Droplets className="size-4 text-sky-600" />{weather.data.current.humidity}% RH</span>
                <span className="flex items-center gap-1.5"><Wind className="size-4 text-teal-600" />{weather.data.current.windSpeed.toFixed(0)} km/h</span>
                <span className="flex items-center gap-1.5"><CloudRain className="size-4 text-blue-600" />{weather.data.current.precipitation} mm</span>
              </div>
            )}
            {weather.data && alerts.length === 0 && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">No severe weather alerts in the 7-day forecast.</p>
            )}
            <ul className="flex flex-col gap-2">
              {alerts.slice(0, 6).map((a) => (
                <li
                  key={a.id}
                  className={cn(
                    "rounded-lg border p-3 text-sm",
                    a.severity === "danger" ? "border-red-200 bg-red-50 text-red-900" : a.severity === "warning" ? "border-amber-200 bg-amber-50 text-amber-900" : "bg-muted",
                  )}
                >
                  <p className="font-semibold">
                    {a.title} <span className="font-normal opacity-75">· {formatShortDate(a.date)}</span>
                  </p>
                  <p>{a.message}</p>
                </li>
              ))}
            </ul>
            <Link href="/crop-risk" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}>
              Crop risk details
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
