"use client";

import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BrainCircuit, CheckCircle2, Cpu, Lightbulb, ShieldAlert, Sparkles, Trophy } from "lucide-react";
import { useId, useState } from "react";
import { MarketComparisonChart } from "@/components/charts/price-charts";
import { PageHeader } from "@/components/layout/page-header";
import { CommoditySelect, Field, StateSelect } from "@/components/shared/pickers";
import { RiskBadge } from "@/components/shared/risk-badge";
import { DataNotice, SourceBadge } from "@/components/shared/source-badge";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/shared/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { useMutation } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { commodityLabel } from "@/lib/catalog";
import { formatINR, formatPct } from "@/lib/utils";
import type { AiInsightResponse } from "@/types";

const PERIODS = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "180", label: "Last 180 days" },
];

export function AiInsightsView() {
  const { settings } = useSettings();
  const [commodityOverride, setCommodity] = useState<string | null>(null);
  const [stateOverride, setState] = useState<string | null>(null);
  const [days, setDays] = useState("90");
  const periodId = useId();
  const commodity = commodityOverride ?? settings.defaultCommodity;
  const state = stateOverride ?? settings.defaultState;

  const { data, error, loading, run } = useMutation<{ commodity: string; state?: string; days: number }, AiInsightResponse>("/api/ai/insights");

  const generate = () => run({ commodity, state: state || undefined, days: Number(days) });
  const insight = data?.insight;
  const TrendIcon = insight?.trend.direction === "rising" ? ArrowUpRight : insight?.trend.direction === "falling" ? ArrowDownRight : ArrowRight;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="AI Market Insights"
        description="Trend and volatility analysis, selling-market comparison, and AI-generated recommendations with plain-language risk explanations."
        actions={
          data && (
            <>
              <Badge variant={data.engine === "gemini" ? "default" : "secondary"}>
                {data.engine === "gemini" ? <Sparkles /> : <Cpu />}
                {data.engine === "gemini" ? `Gemini · ${data.model}` : "Rule-based engine"}
              </Badge>
              <SourceBadge source={data.sources.prices} label="Prices" />
              <SourceBadge source={data.sources.history} label="History" />
            </>
          )
        }
      />

      <Card className="py-4">
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
          <CommoditySelect value={commodity} onChange={setCommodity} />
          <StateSelect value={state} onChange={setState} label="Region" />
          <Field label="Analysis period" htmlFor={periodId}>
            <Select id={periodId} value={days} onChange={(e) => setDays(e.target.value)} options={PERIODS} />
          </Field>
          <Button onClick={generate} disabled={loading} className="h-9">
            <BrainCircuit /> {loading ? "Analysing…" : data ? "Regenerate" : "Generate insights"}
          </Button>
        </CardContent>
      </Card>

      {error && <ErrorState message={error} onRetry={generate} />}
      {loading && <LoadingBlock label={`Analysing ${commodityLabel(commodity)} markets…`} className="min-h-60 rounded-xl border bg-card" />}

      {!loading && !data && !error && (
        <EmptyState
          icon={BrainCircuit}
          title="Generate an AI market analysis"
          description="Choose a commodity, region and period, then generate insights. AgriSense uses Google Gemini when configured, and its transparent rule-based engine otherwise."
          action={
            <Button className="mt-2" onClick={generate}>
              <Sparkles /> Generate insights
            </Button>
          }
          className="min-h-72 bg-card"
        />
      )}

      {!loading && data && insight && (
        <>
          {data.notice && (
            <Alert variant="info">
              <Cpu />
              <AlertTitle>Analysis engine</AlertTitle>
              <AlertDescription>
                <p>{data.notice}</p>
              </AlertDescription>
            </Alert>
          )}
          {(data.sources.prices === "demo" || data.sources.history === "demo") && (
            <DataNotice source="demo" notice="This analysis is based on demonstration data. It shows how the analysis works and must not be used for real trading decisions." />
          )}

          <Card className="border-primary/30 bg-gradient-to-br from-emerald-50 to-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" /> Summary — {commodityLabel(commodity)}
                {state ? ` · ${state}` : ""}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="leading-relaxed">{insight.summary}</p>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Latest average price" value={formatINR(data.stats.latest)} sub="₹ per quintal" />
            <StatCard label="Change over period" value={formatPct(data.stats.changePct)} tone={data.stats.changePct < -3 ? "danger" : data.stats.changePct > 3 ? "success" : "default"} sub={`${formatINR(data.stats.min)} – ${formatINR(data.stats.max)} range`} />
            <StatCard label="Trend per week" value={formatPct(data.stats.weeklyTrendPct)} sub="linear regression" />
            <StatCard label="Daily volatility" value={`${(data.stats.volatility * 100).toFixed(2)}%`} sub="std. dev. of daily change" tone={insight.volatility.level === "Low" ? "success" : insight.volatility.level === "Moderate" ? "warning" : "danger"} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendIcon className={insight.trend.direction === "falling" ? "size-5 text-red-600" : "size-5 text-primary"} /> Market trend analysis
                </CardTitle>
                <CardDescription className="capitalize">Direction: {insight.trend.direction}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{insight.trend.explanation}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="size-5 text-primary" /> Price volatility analysis
                </CardTitle>
                <CardDescription>
                  <RiskBadge level={insight.volatility.level} />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{insight.volatility.explanation}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader>
                <CardTitle>Selling-market comparison</CardTitle>
                <CardDescription>Latest modal price per market (₹/quintal). Compare against transport costs in Logistics.</CardDescription>
              </CardHeader>
              <CardContent>
                {data.rankings.length ? <MarketComparisonChart rankings={data.rankings} /> : <EmptyState title="No market prices available" />}
              </CardContent>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-5 text-amber-500" /> Best markets to sell
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="flex flex-col gap-3">
                  {insight.bestMarkets.length === 0 && <li className="text-sm text-muted-foreground">Not enough market data.</li>}
                  {insight.bestMarkets.map((m, i) => (
                    <li key={m.market} className="flex gap-3 rounded-lg border p-3">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-primary">{i + 1}</span>
                      <div>
                        <p className="font-medium">{m.market}</p>
                        <p className="text-sm text-muted-foreground">{m.reason}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="size-5 text-primary" /> Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2.5">
                  {insight.recommendations.map((r) => (
                    <li key={r} className="flex gap-2.5 text-sm leading-relaxed">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> {r}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="size-5 text-amber-600" /> Risk explanations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-3">
                  {insight.risks.map((r) => (
                    <li key={r.title} className="rounded-lg border-l-4 border-amber-400 bg-amber-50/60 p-3 text-sm">
                      <p className="font-semibold">{r.title}</p>
                      <p className="mt-0.5 leading-relaxed text-muted-foreground">{r.explanation}</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
          <p className="text-xs text-muted-foreground">
            Generated {new Date(data.generatedAt).toLocaleString("en-IN")}. AI-generated analysis can be wrong — use it as decision support alongside local market knowledge.
          </p>
        </>
      )}
    </div>
  );
}
