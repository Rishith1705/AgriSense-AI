"use client";

import { BookmarkPlus, FileDown, FileSpreadsheet, FileText, History } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { MarketComparisonChart, PriceHistoryChart, PriceTrendChart } from "@/components/charts/price-charts";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { CommoditySelect, Field, StateSelect } from "@/components/shared/pickers";
import { DataNotice, SourceBadge } from "@/components/shared/source-badge";
import { ChartSkeleton, ErrorState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { useSettings } from "@/hooks/use-settings";
import { useStatus } from "@/hooks/use-status";
import { rankMarkets, statsFromHistory } from "@/lib/analytics";
import { COMMODITY_NAMES, MARKETS, commodityLabel } from "@/lib/catalog";
import { safeFilename, toCsv } from "@/lib/csv";
import { postJson, qs } from "@/lib/fetcher";
import { exportPdf } from "@/lib/pdf";
import { errorMessage, formatDate, formatINR } from "@/lib/utils";
import type { DataSource, HistoryResponse, MarketSummaryResponse, PricesResponse } from "@/types";

type ReportType = "prices" | "comparison" | "history" | "commodities";

const TYPES: { value: ReportType; label: string; description: string }[] = [
  { value: "prices", label: "Market prices", description: "All mandi price records for a commodity" },
  { value: "comparison", label: "Mandi comparison", description: "Markets ranked by modal price with premium vs average" },
  { value: "history", label: "Price history", description: "Daily modal, min and max prices over time" },
  { value: "commodities", label: "Commodity comparison", description: "Several commodities side by side" },
];

interface Table {
  head: string[];
  rows: (string | number)[][];
}

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReportsView() {
  const { settings } = useSettings();
  const status = useStatus();
  const ids = { market: useId(), days: useId() };
  const [type, setType] = useState<ReportType>("comparison");
  const [commodityOverride, setCommodity] = useState<string | null>(null);
  const [stateOverride, setState] = useState<string | null>(null);
  const [market, setMarket] = useState("");
  const [days, setDays] = useState("90");
  const [selected, setSelected] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<"pdf" | "save" | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const commodity = commodityOverride ?? settings.defaultCommodity;
  const state = stateOverride ?? settings.defaultState;
  const commodities = selected ?? settings.watchlist;
  const supabaseEnabled = Boolean(status.data?.integrations.supabase);

  const prices = useApi<PricesResponse>(type === "prices" || type === "comparison" ? `/api/market/prices${qs({ commodity, state, limit: 1000 })}` : null);
  const history = useApi<HistoryResponse>(type === "history" ? `/api/market/history${qs({ commodity, state: market ? undefined : state, market, days })}` : null);
  const summary = useApi<MarketSummaryResponse>(type === "commodities" && commodities.length ? `/api/market/summary${qs({ commodities: commodities.join(","), state })}` : null);
  const saved = useApi<{ enabled: boolean; reports: { id: string; created_at: string; title: string; report_type: string; row_count: number }[] }>(
    supabaseEnabled ? `/api/reports?v=${message?.text ?? ""}` : null,
  );

  const active = type === "history" ? history : type === "commodities" ? summary : prices;
  const source: DataSource | null =
    type === "history" ? history.data?.source ?? null : type === "commodities" ? summary.data?.priceSource ?? null : prices.data?.source ?? null;
  const rankings = useMemo(() => rankMarkets(prices.data?.records ?? []), [prices.data]);

  const table: Table = useMemo(() => {
    if (type === "prices") {
      return {
        head: ["Date", "State", "District", "Market", "Variety", "Grade", "Min (INR/q)", "Max (INR/q)", "Modal (INR/q)"],
        rows: (prices.data?.records ?? []).map((r) => [r.arrivalDate, r.state, r.district, r.market, r.variety, r.grade, r.minPrice, r.maxPrice, r.modalPrice]),
      };
    }
    if (type === "comparison") {
      return {
        head: ["Rank", "Market", "District", "State", "Modal (INR/q)", "Min (INR/q)", "Max (INR/q)", "vs Average (%)"],
        rows: rankings.map((r, i) => [i + 1, r.market, r.district, r.state, r.modalPrice, r.minPrice, r.maxPrice, r.premiumPct]),
      };
    }
    if (type === "history") {
      return {
        head: ["Date", "Min (INR/q)", "Max (INR/q)", "Modal (INR/q)"],
        rows: (history.data?.points ?? []).map((p) => [p.date, p.minPrice, p.maxPrice, p.modalPrice]),
      };
    }
    return {
      head: ["Commodity", "Avg Modal (INR/q)", "Min (INR/q)", "Max (INR/q)", "Markets", "7-day Change (%)"],
      rows: (summary.data?.summaries ?? []).map((s) => [commodityLabel(s.commodity), s.avgModalPrice, s.minPrice, s.maxPrice, s.marketCount, s.changePct7d ?? "n/a"]),
    };
  }, [type, prices.data, rankings, history.data, summary.data]);

  const typeLabel = TYPES.find((t) => t.value === type)!.label;
  const title = type === "commodities" ? `${typeLabel} report` : `${typeLabel} — ${commodityLabel(commodity)}`;
  const scope = type === "history" && market ? market : state || "All states";
  const baseName = `${safeFilename(`agrisense-${type}-${type === "commodities" ? "watchlist" : commodityLabel(commodity)}`)}-${new Date().toISOString().slice(0, 10)}`;
  const demoNotice = source === "demo" ? "DEMONSTRATION DATA: the values in this report are synthetic and are NOT real market prices." : undefined;

  function exportCsv() {
    const csv = toCsv([...table.head, "Data Source"], table.rows.map((r) => [...r, source ?? ""]));
    download(`﻿${demoNotice ? `"${demoNotice}"\r\n` : ""}${csv}`, `${baseName}.csv`, "text/csv;charset=utf-8");
  }

  async function exportPdfReport() {
    setBusy("pdf");
    setMessage(null);
    try {
      const summaryRows: [string, string][] = [];
      if (type === "history" && history.data) {
        const st = statsFromHistory(history.data.points);
        summaryRows.push(
          ["Latest modal price", `Rs ${st.latest.toLocaleString("en-IN")}`],
          ["Change over period", `${st.changePct.toFixed(1)}%`],
          ["Trend per week", `${st.weeklyTrendPct.toFixed(2)}%`],
          ["Daily volatility", `${(st.volatility * 100).toFixed(2)}%`],
        );
      } else if (type === "comparison" && rankings.length) {
        const avg = rankings.reduce((a, r) => a + r.modalPrice, 0) / rankings.length;
        summaryRows.push(
          ["Markets compared", String(rankings.length)],
          ["Average modal price", `Rs ${Math.round(avg).toLocaleString("en-IN")}`],
          ["Highest", `${rankings[0].market} (Rs ${rankings[0].modalPrice.toLocaleString("en-IN")})`],
          ["Lowest", `${rankings[rankings.length - 1].market} (Rs ${rankings[rankings.length - 1].modalPrice.toLocaleString("en-IN")})`],
        );
      }
      await exportPdf({
        title,
        subtitle: TYPES.find((t) => t.value === type)!.description,
        meta: [
          ["Scope", scope],
          ...(type === "history" ? ([["Period", `Last ${days} days`]] as [string, string][]) : []),
          ...(type === "commodities" ? ([["Commodities", commodities.map(commodityLabel).join(", ")]] as [string, string][]) : []),
          ["Data source", source ?? "n/a"],
          ["Rows", String(table.rows.length)],
        ],
        notice: demoNotice,
        summary: summaryRows,
        head: table.head,
        body: table.rows,
        filename: `${baseName}.pdf`,
      });
    } catch (err) {
      setMessage({ kind: "error", text: `PDF export failed: ${errorMessage(err)}` });
    } finally {
      setBusy(null);
    }
  }

  async function saveReport() {
    setBusy("save");
    setMessage(null);
    try {
      await postJson("/api/reports", {
        title,
        reportType: type === "commodities" ? "comparison" : type,
        params: { commodity: type === "commodities" ? commodities.join(",").slice(0, 120) : commodity, state: state || "All", market, days: Number(days) },
        rowCount: table.rows.length,
      });
      setMessage({ kind: "ok", text: `Saved "${title}" to report history.` });
    } catch (err) {
      setMessage({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  const previewColumns: Column<(string | number)[]>[] = table.head.map((h, i) => ({
    key: String(i),
    header: h.replace(" (INR/q)", ""),
    accessor: (r) => r[i],
    render: (r) => (h.includes("INR") && typeof r[i] === "number" ? formatINR(r[i] as number) : h === "Date" ? formatDate(String(r[i])) : r[i]),
    align: typeof table.rows[0]?.[i] === "number" ? "right" : "left",
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reports"
        description="Preview, then download market reports as CSV or export them as branded PDF documents."
        actions={
          <>
            {source && <SourceBadge source={source} />}
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={!table.rows.length || active.loading}>
              <FileSpreadsheet /> Download CSV
            </Button>
            <Button size="sm" onClick={exportPdfReport} disabled={!table.rows.length || active.loading || busy === "pdf"}>
              <FileDown /> {busy === "pdf" ? "Building PDF…" : "Export PDF"}
            </Button>
            {supabaseEnabled && (
              <Button variant="secondary" size="sm" onClick={saveReport} disabled={!table.rows.length || busy === "save"}>
                <BookmarkPlus /> Save
              </Button>
            )}
          </>
        }
      />

      <Card className="py-4">
        <CardContent className="flex flex-col gap-4">
          <Tabs ariaLabel="Report type" value={type} onValueChange={setType} items={TYPES.map((t) => ({ value: t.value, label: t.label }))} className="h-auto flex-wrap justify-start" />
          <p className="text-sm text-muted-foreground">{TYPES.find((t) => t.value === type)!.description}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {type !== "commodities" && <CommoditySelect value={commodity} onChange={setCommodity} />}
            <StateSelect value={state} onChange={setState} label="Region" />
            {type === "history" && (
              <>
                <Field label="Market (optional)" htmlFor={ids.market}>
                  <Select id={ids.market} value={market} onChange={(e) => setMarket(e.target.value)} options={MARKETS.map((m) => ({ value: m.market, label: `${m.name} — ${m.state}` }))} placeholder="Regional average" />
                </Field>
                <Field label="Period" htmlFor={ids.days}>
                  <Select id={ids.days} value={days} onChange={(e) => setDays(e.target.value)} options={["30", "90", "180", "365"].map((d) => ({ value: d, label: `Last ${d} days` }))} />
                </Field>
              </>
            )}
          </div>
          {type === "commodities" && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Commodities (up to 8)</legend>
              <div className="flex flex-wrap gap-2">
                {COMMODITY_NAMES.map((c) => {
                  const on = commodities.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && commodities.length >= 8}
                      onClick={() => setSelected(on ? commodities.filter((x) => x !== c) : [...commodities, c])}
                      className={`rounded-full border px-3 py-1 text-sm transition-colors disabled:opacity-40 ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}
                    >
                      {commodityLabel(c)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
        </CardContent>
      </Card>

      {message && <p className={message.kind === "ok" ? "text-sm text-emerald-700" : "text-sm text-red-700"}>{message.text}</p>}
      {source === "demo" && <DataNotice source="demo" notice="This report contains demonstration data. Exports are labelled accordingly and must not be used as real market prices." />}
      {active.error && <ErrorState message={active.error} onRetry={active.reload} />}

      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {scope} · {table.rows.length} rows
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {active.loading && !active.data ? (
            <ChartSkeleton />
          ) : type === "comparison" && rankings.length ? (
            <MarketComparisonChart rankings={rankings} height={280} />
          ) : type === "history" && history.data ? (
            <PriceHistoryChart points={history.data.points} height={280} />
          ) : type === "commodities" && summary.data ? (
            <PriceTrendChart normalize height={280} series={summary.data.summaries.map((s) => ({ name: s.commodity, data: s.trend }))} />
          ) : null}
          <DataTable rows={table.rows} columns={previewColumns} rowKey={(r) => r.join("|")} pageSize={12} />
        </CardContent>
      </Card>

      {supabaseEnabled && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-5 text-primary" /> Saved reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {(saved.data?.reports ?? []).length === 0 && <li className="py-3 text-sm text-muted-foreground">No saved reports yet.</li>}
              {(saved.data?.reports ?? []).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="flex items-center gap-2">
                    <FileText className="size-4 text-muted-foreground" />
                    {r.title}
                  </span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Badge variant="secondary">{r.report_type}</Badge>
                    {r.row_count} rows · {formatDate(r.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
