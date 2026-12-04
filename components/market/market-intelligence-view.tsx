"use client";

import { CalendarDays, Download, IndianRupee, MapPin, RotateCcw, Store } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { MarketComparisonChart, PriceHistoryChart } from "@/components/charts/price-charts";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { CommoditySelect, Field } from "@/components/shared/pickers";
import { DataNotice, SourceBadge } from "@/components/shared/source-badge";
import { ChangeIndicator, StatCard } from "@/components/shared/stat-card";
import { ChartSkeleton, EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { rankMarkets, statsFromHistory } from "@/lib/analytics";
import { commodityLabel } from "@/lib/catalog";
import { qs } from "@/lib/fetcher";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { HistoryResponse, MarketRanking, PriceRecord, PricesResponse } from "@/types";

const DAY_OPTIONS = ["30", "90", "180", "365"] as const;
type Days = (typeof DAY_OPTIONS)[number];

const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b));

export function MarketIntelligenceView() {
  const { settings } = useSettings();
  const [commodityOverride, setCommodity] = useState<string | null>(null);
  const commodity = commodityOverride ?? settings.defaultCommodity;
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [market, setMarket] = useState("");
  const [days, setDays] = useState<Days>("90");
  const ids = { state: useId(), district: useId(), market: useId() };

  const prices = useApi<PricesResponse>(`/api/market/prices${qs({ commodity, limit: 1000 })}`);
  const all = useMemo(() => prices.data?.records ?? [], [prices.data]);

  const stateOptions = useMemo(() => uniq(all.map((r) => r.state)), [all]);
  const districtOptions = useMemo(() => uniq(all.filter((r) => !state || r.state === state).map((r) => r.district)), [all, state]);
  const marketOptions = useMemo(
    () => uniq(all.filter((r) => (!state || r.state === state) && (!district || r.district === district)).map((r) => r.market)),
    [all, state, district],
  );

  const filtered = useMemo(
    () => all.filter((r) => (!state || r.state === state) && (!district || r.district === district) && (!market || r.market === market)),
    [all, state, district, market],
  );
  const regional = useMemo(() => all.filter((r) => (!state || r.state === state) && (!district || r.district === district)), [all, state, district]);
  const rankings = useMemo(() => rankMarkets(regional), [regional]);

  const historyMarket = market || null;
  const history = useApi<HistoryResponse>(
    `/api/market/history${qs({ commodity, market: historyMarket, state: historyMarket ? undefined : state, days })}`,
  );
  const historyStats = useMemo(() => (history.data ? statsFromHistory(history.data.points) : null), [history.data]);

  const avgModal = filtered.length ? Math.round(filtered.reduce((a, r) => a + r.modalPrice, 0) / filtered.length) : 0;
  const latestDate = filtered.reduce((d, r) => (r.arrivalDate > d ? r.arrivalDate : d), "");

  function reset() {
    setState("");
    setDistrict("");
    setMarket("");
  }

  const columns: Column<PriceRecord>[] = [
    { key: "market", header: "Market", accessor: (r) => r.market, render: (r) => <span className="font-medium">{r.market}</span> },
    { key: "district", header: "District", accessor: (r) => r.district },
    { key: "state", header: "State", accessor: (r) => r.state },
    { key: "variety", header: "Variety", accessor: (r) => r.variety },
    { key: "min", header: "Min", accessor: (r) => r.minPrice, render: (r) => formatINR(r.minPrice), align: "right" },
    { key: "max", header: "Max", accessor: (r) => r.maxPrice, render: (r) => formatINR(r.maxPrice), align: "right" },
    { key: "modal", header: "Modal", accessor: (r) => r.modalPrice, render: (r) => <span className="font-semibold">{formatINR(r.modalPrice)}</span>, align: "right" },
    { key: "date", header: "Date", accessor: (r) => r.arrivalDate, render: (r) => formatDate(r.arrivalDate) },
  ];

  const rankColumns: Column<MarketRanking>[] = [
    { key: "market", header: "Market", accessor: (r) => r.market, render: (r) => <span className="font-medium">{r.market}</span> },
    { key: "state", header: "State", accessor: (r) => r.state },
    { key: "modal", header: "Modal", accessor: (r) => r.modalPrice, render: (r) => formatINR(r.modalPrice), align: "right" },
    { key: "premium", header: "vs avg", accessor: (r) => r.premiumPct, render: (r) => <ChangeIndicator value={r.premiumPct} />, align: "right" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Market Intelligence"
        description="Search mandi prices by commodity, state, district and market. Compare markets and explore historical price movement."
        actions={
          <>
            {prices.data && <SourceBadge source={prices.data.source} label="Prices" />}
            <a
              href={`/api/reports/csv${qs({ type: "prices", commodity, state, market })}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Download /> CSV
            </a>
          </>
        }
      />

      <Card className="py-4">
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_auto] lg:items-end">
          <CommoditySelect
            value={commodity}
            onChange={(v) => {
              setCommodity(v);
              reset();
            }}
          />
          <Field label="State" htmlFor={ids.state}>
            <Select
              id={ids.state}
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setDistrict("");
                setMarket("");
              }}
              options={stateOptions.map((s) => ({ value: s, label: s }))}
              placeholder="All states"
            />
          </Field>
          <Field label="District" htmlFor={ids.district}>
            <Select
              id={ids.district}
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setMarket("");
              }}
              options={districtOptions.map((s) => ({ value: s, label: s }))}
              placeholder="All districts"
            />
          </Field>
          <Field label="Mandi (market)" htmlFor={ids.market}>
            <Select id={ids.market} value={market} onChange={(e) => setMarket(e.target.value)} options={marketOptions.map((s) => ({ value: s, label: s }))} placeholder="All markets" />
          </Field>
          <Button variant="ghost" onClick={reset} disabled={!state && !district && !market}>
            <RotateCcw /> Reset
          </Button>
        </CardContent>
      </Card>

      {prices.data && <DataNotice source={prices.data.source} notice={prices.data.notice} />}
      {prices.error && <ErrorState message={prices.error} onRetry={prices.reload} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Average modal price" value={avgModal ? formatINR(avgModal) : "—"} icon={IndianRupee} sub="per quintal" />
        <StatCard
          label="Price range"
          value={filtered.length ? `${formatINR(Math.min(...filtered.map((r) => r.minPrice)))} – ${formatINR(Math.max(...filtered.map((r) => r.maxPrice)))}` : "—"}
          icon={Store}
          sub="lowest min to highest max"
          className="[&_p.text-2xl]:text-xl"
        />
        <StatCard label="Markets reporting" value={new Set(filtered.map((r) => `${r.state}|${r.market}`)).size} icon={MapPin} sub={`${filtered.length} price records`} />
        <StatCard label="Latest arrival date" value={latestDate ? formatDate(latestDate) : "—"} icon={CalendarDays} sub={commodityLabel(commodity)} className="[&_p.text-2xl]:text-xl" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historical prices — {market || (state ? `${state} average` : "all-market average")}</CardTitle>
          <CardDescription>
            Modal price with the min–max band, ₹ per quintal.{" "}
            {historyStats && (
              <span>
                Change over period: <ChangeIndicator value={historyStats.changePct} /> · Trend {historyStats.weeklyTrendPct > 0 ? "+" : ""}
                {historyStats.weeklyTrendPct.toFixed(1)}%/week
              </span>
            )}
          </CardDescription>
          <CardAction className="flex flex-wrap items-center gap-2">
            {history.data && <SourceBadge source={history.data.source} />}
            <Tabs ariaLabel="History period" value={days} onValueChange={setDays} items={DAY_OPTIONS.map((d) => ({ value: d, label: d === "365" ? "1Y" : `${d}D` }))} />
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {history.data?.notice && <DataNotice source={history.data.source} notice={history.data.notice} />}
          {history.error && <ErrorState message={history.error} onRetry={history.reload} />}
          {history.loading && !history.data ? <ChartSkeleton /> : history.data && <PriceHistoryChart points={history.data.points} />}
          <p className="text-xs text-muted-foreground">Tip: select a mandi above, or click a row in the price table, to see that market&apos;s history.</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>Mandi comparison</CardTitle>
            <CardDescription>Latest modal price by market{state ? ` in ${state}` : ""}. Darker bars are above the average.</CardDescription>
          </CardHeader>
          <CardContent>
            {prices.loading && !prices.data ? (
              <ChartSkeleton />
            ) : rankings.length ? (
              <MarketComparisonChart rankings={rankings} />
            ) : (
              <EmptyState title="No markets to compare" description="Try another commodity or clear the filters." />
            )}
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Market ranking</CardTitle>
            <CardDescription>Premium or discount versus the average modal price.</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              rows={rankings}
              columns={rankColumns}
              rowKey={(r) => `${r.state}|${r.market}`}
              searchable={false}
              pageSize={8}
              initialSort={{ key: "modal", dir: "desc" }}
              onRowClick={(r) => {
                setState(r.state);
                setDistrict(r.district);
                setMarket(r.market);
              }}
              selectedKey={market ? `${state}|${market}` : null}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Price records</CardTitle>
          <CardDescription>Minimum, maximum and modal prices (₹/quintal). Sort by any column, filter by text, or click a row to view its history.</CardDescription>
        </CardHeader>
        <CardContent>
          {prices.loading && !prices.data ? (
            <LoadingBlock label="Loading prices…" />
          ) : (
            <DataTable
              rows={filtered}
              columns={columns}
              rowKey={(r) => `${r.state}|${r.district}|${r.market}|${r.variety}|${r.grade}|${r.arrivalDate}`}
              initialSort={{ key: "modal", dir: "desc" }}
              onRowClick={(r) => {
                setState(r.state);
                setDistrict(r.district);
                setMarket(r.market);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              emptyMessage={prices.data?.records.length === 0 ? "No price records were returned for this commodity." : undefined}
            />
          )}
        </CardContent>
      </Card>
      <p className={cn("text-xs text-muted-foreground")}>
        Prices are in Indian Rupees per quintal (100 kg) as reported by APMC mandis. Always confirm with your local mandi before trading.
      </p>
    </div>
  );
}
