import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";
import type { CombinedRiskResult, PricePoint, PriceRecord } from "@/types";

let cached: { url: string; client: SupabaseClient } | null = null;

/** Server-side Supabase client using the service role key, or null when not configured. */
export function getSupabase(): SupabaseClient | null {
  const url = serverEnv.supabaseUrl();
  const key = serverEnv.supabaseServiceKey();
  if (!url || !key) return null;
  if (!cached || cached.url !== url) {
    cached = {
      url,
      client: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    };
  }
  return cached.client;
}

/** Upserts live price records so that real history accumulates over time. */
export async function savePriceSnapshot(records: PriceRecord[]): Promise<void> {
  const sb = getSupabase();
  if (!sb || records.length === 0) return;
  const rows = records.map((r) => ({
    arrival_date: r.arrivalDate,
    state: r.state,
    district: r.district,
    market: r.market,
    commodity: r.commodity,
    variety: r.variety,
    grade: r.grade,
    min_price: r.minPrice,
    max_price: r.maxPrice,
    modal_price: r.modalPrice,
    source: "data.gov.in",
  }));
  const { error } = await sb
    .from("market_prices")
    .upsert(rows, { onConflict: "arrival_date,state,district,market,commodity,variety,grade" });
  if (error) console.error("[supabase] price snapshot failed:", error.message);
}

/** Daily average price history from stored live snapshots. */
export async function fetchStoredHistory(
  commodity: string,
  opts: { state?: string | null; market?: string | null; since: string },
): Promise<PricePoint[]> {
  const sb = getSupabase();
  if (!sb) return [];
  let query = sb
    .from("market_prices")
    .select("arrival_date, min_price, max_price, modal_price")
    .ilike("commodity", commodity)
    .gte("arrival_date", opts.since)
    .order("arrival_date", { ascending: true })
    .limit(5000);
  if (opts.state) query = query.ilike("state", opts.state);
  if (opts.market) query = query.ilike("market", opts.market);

  const { data, error } = await query;
  if (error) {
    console.error("[supabase] history query failed:", error.message);
    return [];
  }

  const byDate = new Map<string, { min: number[]; max: number[]; modal: number[] }>();
  for (const row of data ?? []) {
    const d = String(row.arrival_date).slice(0, 10);
    const entry = byDate.get(d) ?? { min: [], max: [], modal: [] };
    entry.min.push(Number(row.min_price));
    entry.max.push(Number(row.max_price));
    entry.modal.push(Number(row.modal_price));
    byDate.set(d, entry);
  }
  const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
  return [...byDate.entries()].map(([date, e]) => ({
    date,
    minPrice: avg(e.min),
    maxPrice: avg(e.max),
    modalPrice: avg(e.modal),
  }));
}

export async function saveRiskAssessment(result: CombinedRiskResult): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb
    .from("risk_assessments")
    .insert({
      commodity: result.inputs.commodity,
      crop: result.inputs.crop,
      location: result.inputs.location,
      state: result.inputs.state,
      market_risk: result.market.score,
      weather_risk: result.weather.score,
      logistics_risk: result.logistics.score,
      combined_score: result.score,
      risk_level: result.level,
      details: result,
    })
    .select("id")
    .single();
  if (error) {
    console.error("[supabase] save assessment failed:", error.message);
    return null;
  }
  return data?.id ?? null;
}

export interface StoredAssessment {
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

export async function listRiskAssessments(limit = 20): Promise<StoredAssessment[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("risk_assessments")
    .select("id, created_at, commodity, crop, location, market_risk, weather_risk, logistics_risk, combined_score, risk_level")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[supabase] list assessments failed:", error.message);
    return [];
  }
  return (data ?? []) as StoredAssessment[];
}

export interface StoredReport {
  id: string;
  created_at: string;
  title: string;
  report_type: string;
  params: Record<string, unknown>;
  row_count: number;
}

export async function saveReport(report: {
  title: string;
  reportType: string;
  params: Record<string, unknown>;
  rowCount: number;
}): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb
    .from("saved_reports")
    .insert({ title: report.title, report_type: report.reportType, params: report.params, row_count: report.rowCount })
    .select("id")
    .single();
  if (error) {
    console.error("[supabase] save report failed:", error.message);
    return null;
  }
  return data?.id ?? null;
}

export async function listReports(limit = 20): Promise<StoredReport[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("saved_reports")
    .select("id, created_at, title, report_type, params, row_count")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[supabase] list reports failed:", error.message);
    return [];
  }
  return (data ?? []) as StoredReport[];
}
