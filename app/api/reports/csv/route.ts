import { handle, parseQuery } from "@/lib/api";
import { rankMarkets } from "@/lib/analytics";
import { commodityLabel } from "@/lib/catalog";
import { safeFilename, toCsv } from "@/lib/csv";
import { reportQuerySchema } from "@/lib/validation";
import { getHistory, getPrices } from "@/services/market";

export const dynamic = "force-dynamic";

/** GET /api/reports/csv?type=prices|comparison|history&commodity=...&state=&market=&days= */
export async function GET(req: Request) {
  return handle(async () => {
    const q = parseQuery(reportQuerySchema, req.url);
    let csv: string;
    let source: string;

    if (q.type === "history") {
      const h = await getHistory(q.commodity, { state: q.state, market: q.market, days: q.days });
      source = h.source;
      csv = toCsv(
        ["Date", "Commodity", "Market", "State", "Min Price (INR/q)", "Max Price (INR/q)", "Modal Price (INR/q)", "Data Source"],
        h.points.map((p) => [p.date, h.commodity, q.market ?? "All markets (average)", q.state ?? "All", p.minPrice, p.maxPrice, p.modalPrice, h.source]),
      );
    } else {
      const prices = await getPrices({ commodity: q.commodity, state: q.state, market: q.market, limit: 1000 });
      source = prices.source;
      if (q.type === "comparison") {
        csv = toCsv(
          ["Rank", "Market", "District", "State", "Modal Price (INR/q)", "Min Price (INR/q)", "Max Price (INR/q)", "Premium vs Average (%)", "Data Source"],
          rankMarkets(prices.records).map((r, i) => [i + 1, r.market, r.district, r.state, r.modalPrice, r.minPrice, r.maxPrice, r.premiumPct, prices.source]),
        );
      } else {
        csv = toCsv(
          ["Arrival Date", "State", "District", "Market", "Commodity", "Variety", "Grade", "Min Price (INR/q)", "Max Price (INR/q)", "Modal Price (INR/q)", "Data Source"],
          prices.records.map((r) => [r.arrivalDate, r.state, r.district, r.market, r.commodity, r.variety, r.grade, r.minPrice, r.maxPrice, r.modalPrice, prices.source]),
        );
      }
    }

    if (source === "demo") {
      csv = `"DEMONSTRATION DATA - synthetic values, NOT real market prices"\r\n${csv}`;
    }

    const filename = `${safeFilename(`agrisense-${q.type}-${commodityLabel(q.commodity)}`)}-${new Date().toISOString().slice(0, 10)}.csv`;
    return new Response(`﻿${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  });
}
