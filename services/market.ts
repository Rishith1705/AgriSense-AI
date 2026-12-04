import "server-only";
import { after } from "next/server";
import { findMarketLocation, getCommodity } from "@/lib/catalog";
import {
  DEMO_HISTORY_NOTICE,
  DEMO_PRICE_NOTICE,
  demoAverageHistory,
  demoHistory,
  demoRecords,
} from "@/lib/demo-data";
import { serverEnv } from "@/lib/env";
import { addDays, todayIST } from "@/lib/utils";
import type {
  CommoditySummary,
  DataSource,
  HistoryResponse,
  MarketSummaryResponse,
  PriceRecord,
  PricesResponse,
} from "@/types";
import { fetchStoredHistory, getSupabase, savePriceSnapshot } from "./supabase";

const DATA_GOV_BASE = "https://api.data.gov.in/resource/";

export interface PriceQuery {
  commodity: string;
  state?: string;
  district?: string;
  market?: string;
  limit?: number;
}

const eq = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Converts dd/mm/yyyy (data.gov.in) or yyyy-mm-dd into ISO yyyy-mm-dd. */
export function parseArrivalDate(value: string): string | null {
  const s = value.trim();
  let m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

/**
 * Normalises one data.gov.in record. The API has used both snake_case
 * (`modal_price`) and XML-escaped title case (`Modal_x0020_Price`) field names.
 */
export function normalizeRecord(raw: Record<string, unknown>): PriceRecord | null {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) r[k.toLowerCase().replace(/_x0020_/g, "_")] = v;

  const str = (k: string) => (r[k] === undefined || r[k] === null ? "" : String(r[k]).trim());
  const num = (k: string) => {
    const n = Number(String(r[k] ?? "").replace(/,/g, ""));
    return Number.isFinite(n) ? n : NaN;
  };

  const arrivalDate = parseArrivalDate(str("arrival_date"));
  const modalPrice = num("modal_price");
  if (!arrivalDate || !str("commodity") || !str("market") || !(modalPrice > 0)) return null;

  const minPrice = num("min_price");
  const maxPrice = num("max_price");
  return {
    state: str("state"),
    district: str("district"),
    market: str("market"),
    commodity: str("commodity"),
    variety: str("variety") || "Other",
    grade: str("grade") || "FAQ",
    arrivalDate,
    minPrice: minPrice > 0 ? minPrice : modalPrice,
    maxPrice: maxPrice > 0 ? maxPrice : modalPrice,
    modalPrice,
  };
}

function applyFilters(records: PriceRecord[], q: PriceQuery): PriceRecord[] {
  return records.filter(
    (r) =>
      eq(r.commodity, q.commodity) &&
      (!q.state || eq(r.state, q.state)) &&
      (!q.district || eq(r.district, q.district)) &&
      (!q.market || eq(r.market, q.market)),
  );
}

async function fetchLivePrices(q: PriceQuery, apiKey: string): Promise<PriceRecord[]> {
  const url = new URL(`${DATA_GOV_BASE}${serverEnv.dataGovResource()}`);
  url.searchParams.set("api-key", apiKey);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(q.limit ?? 500));
  url.searchParams.set("offset", "0");
  url.searchParams.set("filters[commodity]", q.commodity);
  if (q.state) url.searchParams.set("filters[state.keyword]", q.state);
  if (q.district) url.searchParams.set("filters[district]", q.district);
  if (q.market) url.searchParams.set("filters[market]", q.market);

  const res = await fetch(url, { next: { revalidate: 900 }, signal: AbortSignal.timeout(15_000) });
  // Never include the URL in errors: it contains the API key.
  if (!res.ok) throw new Error(`data.gov.in responded with HTTP ${res.status}`);
  const body = (await res.json()) as { records?: unknown };
  if (!Array.isArray(body.records)) throw new Error("data.gov.in returned an unexpected response");

  const records = body.records
    .map((raw) => (raw && typeof raw === "object" ? normalizeRecord(raw as Record<string, unknown>) : null))
    .filter((r): r is PriceRecord => r !== null);
  // Filter locally as well, in case the API ignores a filter parameter.
  return applyFilters(records, q);
}

function demoPrices(q: PriceQuery, notice = DEMO_PRICE_NOTICE): PricesResponse {
  const name = getCommodity(q.commodity)?.name ?? q.commodity;
  return {
    records: applyFilters(demoRecords(name), { ...q, commodity: name }),
    source: "demo",
    fetchedAt: new Date().toISOString(),
    notice,
  };
}

export async function getPrices(q: PriceQuery): Promise<PricesResponse> {
  const apiKey = serverEnv.dataGovKey();
  if (!apiKey) return demoPrices(q);

  try {
    const records = await fetchLivePrices(q, apiKey);
    if (records.length > 0 && getSupabase()) {
      after(() => savePriceSnapshot(records));
    }
    return {
      records,
      source: "data.gov.in",
      fetchedAt: new Date().toISOString(),
      notice: records.length === 0 ? "No live records were reported for this selection in the latest data.gov.in release." : undefined,
    };
  } catch (err) {
    console.error("[market] live fetch failed:", err instanceof Error ? err.message : err);
    return demoPrices(
      q,
      "Live data.gov.in prices are temporarily unavailable, so demonstration data is shown. These are NOT real market prices.",
    );
  }
}

export async function getHistory(
  commodity: string,
  opts: { state?: string | null; market?: string | null; days: number },
): Promise<HistoryResponse> {
  const name = getCommodity(commodity)?.name ?? commodity;
  const since = addDays(todayIST(), -opts.days);
  const stored = await fetchStoredHistory(name, { state: opts.state, market: opts.market, since });
  if (stored.length >= 5) {
    return { commodity: name, market: opts.market ?? null, state: opts.state ?? null, points: stored, source: "supabase" };
  }

  const loc = opts.market ? findMarketLocation(opts.market) : undefined;
  const points = loc ? demoHistory(name, loc.id, opts.days) : demoAverageHistory(name, opts.days, opts.state);
  return {
    commodity: name,
    market: opts.market ?? null,
    state: opts.state ?? null,
    points,
    source: "demo",
    notice:
      stored.length > 0
        ? `Only ${stored.length} stored day(s) of real history so far. ${DEMO_HISTORY_NOTICE}`
        : DEMO_HISTORY_NOTICE,
  };
}

export async function getMarketSummary(commodities: string[], state?: string): Promise<MarketSummaryResponse> {
  const priceSources = new Set<DataSource>();
  const historySources = new Set<DataSource>();
  const notices = new Set<string>();

  const summaries = await Promise.all(
    commodities.map(async (commodity): Promise<CommoditySummary> => {
      const [prices, history] = await Promise.all([
        getPrices({ commodity, state, limit: 500 }),
        getHistory(commodity, { state, days: 30 }),
      ]);
      priceSources.add(prices.source);
      historySources.add(history.source);
      if (prices.notice) notices.add(prices.notice);

      const modal = prices.records.map((r) => r.modalPrice);
      const pts = history.points;
      const last = pts[pts.length - 1]?.modalPrice;
      const weekAgo = pts[pts.length - 8]?.modalPrice;
      return {
        commodity: getCommodity(commodity)?.name ?? commodity,
        avgModalPrice: modal.length ? Math.round(modal.reduce((a, b) => a + b, 0) / modal.length) : 0,
        minPrice: modal.length ? Math.min(...prices.records.map((r) => r.minPrice)) : 0,
        maxPrice: modal.length ? Math.max(...prices.records.map((r) => r.maxPrice)) : 0,
        marketCount: new Set(prices.records.map((r) => `${r.state}|${r.market}`)).size,
        changePct7d: last && weekAgo ? Math.round(((last - weekAgo) / weekAgo) * 1000) / 10 : null,
        trend: pts.map((p) => ({ date: p.date, price: p.modalPrice })),
      };
    }),
  );

  const pick = (s: Set<DataSource>): DataSource => (s.has("demo") ? "demo" : [...s][0] ?? "demo");
  return {
    summaries,
    priceSource: pick(priceSources),
    historySource: pick(historySources),
    fetchedAt: new Date().toISOString(),
    notice: [...notices][0],
  };
}
