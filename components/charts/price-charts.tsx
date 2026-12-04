"use client";

import { useMemo } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { commodityLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/utils";
import type { MarketRanking, PricePoint } from "@/types";
import { AXIS_PROPS, CHART_COLORS, GRID_PROPS, TOOLTIP_STYLE, compactINR, shortDateTick } from "./chart-theme";

const inrFormatter = (v: unknown) => formatINR(Number(v));

/** Multi-commodity modal-price trend. */
export function PriceTrendChart({
  series,
  height = 300,
  normalize = false,
}: {
  series: { name: string; data: { date: string; price: number }[] }[];
  height?: number;
  /** Plot each series as % change from its first value so different price levels are comparable. */
  normalize?: boolean;
}) {
  const data = useMemo(() => {
    const byDate = new Map<string, Record<string, number | string>>();
    for (const s of series) {
      const base = s.data[0]?.price || 1;
      for (const p of s.data) {
        const row = byDate.get(p.date) ?? { date: p.date };
        row[s.name] = normalize ? Math.round(((p.price - base) / base) * 1000) / 10 : p.price;
        byDate.set(p.date, row);
      }
    }
    return [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [series, normalize]);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey="date" tickFormatter={shortDateTick} minTickGap={24} {...AXIS_PROPS} />
        <YAxis width={normalize ? 48 : 60} tickFormatter={(v) => (normalize ? `${v}%` : compactINR(v))} {...AXIS_PROPS} />
        <Tooltip
          {...TOOLTIP_STYLE}
          labelFormatter={(l) => shortDateTick(String(l))}
          formatter={(v, name) => [normalize ? `${Number(v) > 0 ? "+" : ""}${v}%` : formatINR(Number(v)), commodityLabel(String(name))]}
        />
        <Legend formatter={(v) => commodityLabel(String(v))} wrapperStyle={{ fontSize: 12 }} />
        {normalize && <ReferenceLine y={0} stroke="#94a3b8" />}
        {series.map((s, i) => (
          <Line key={s.name} type="monotone" dataKey={s.name} stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Modal price with min-max band for one series. */
export function PriceHistoryChart({ points, height = 320 }: { points: PricePoint[]; height?: number }) {
  const data = points.map((p) => ({ ...p, range: [p.minPrice, p.maxPrice] as [number, number] }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16a34a" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#16a34a" stopOpacity={0.06} />
          </linearGradient>
        </defs>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey="date" tickFormatter={shortDateTick} minTickGap={28} {...AXIS_PROPS} />
        <YAxis width={60} tickFormatter={compactINR} domain={["auto", "auto"]} {...AXIS_PROPS} />
        <Tooltip
          {...TOOLTIP_STYLE}
          labelFormatter={(l) => shortDateTick(String(l))}
          formatter={(v, name) =>
            Array.isArray(v) ? [`${formatINR(Number(v[0]))} – ${formatINR(Number(v[1]))}`, "Min – Max"] : [formatINR(Number(v)), String(name)]
          }
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="range" name="Min – Max range" stroke="none" fill="url(#bandFill)" activeDot={false} />
        <Line type="monotone" dataKey="modalPrice" name="Modal price" stroke="#15803d" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Modal price per market, highlighting markets above the average. */
export function MarketComparisonChart({ rankings, height = 320, limit = 12 }: { rankings: MarketRanking[]; height?: number; limit?: number }) {
  const data = rankings.slice(0, limit).map((r) => ({ name: r.market, modal: r.modalPrice, min: r.minPrice, max: r.maxPrice, premium: r.premiumPct }));
  const avg = rankings.length ? rankings.reduce((a, r) => a + r.modalPrice, 0) / rankings.length : 0;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 40 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey="name" interval={0} angle={-35} textAnchor="end" height={60} {...AXIS_PROPS} />
        <YAxis width={60} tickFormatter={compactINR} {...AXIS_PROPS} />
        <Tooltip
          {...TOOLTIP_STYLE}
          cursor={{ fill: "#f0f7f2" }}
          formatter={(v, name) => [inrFormatter(v), name === "modal" ? "Modal price" : String(name)]}
        />
        <ReferenceLine y={avg} stroke="#d97706" strokeDasharray="4 4" label={{ value: "Average", position: "insideTopRight", fill: "#b45309", fontSize: 11 }} />
        <Bar dataKey="modal" name="modal" radius={[6, 6, 0, 0]} maxBarSize={42}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.modal >= avg ? "#16a34a" : "#86c79b"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Tiny trend line for stat cards. */
export function Sparkline({ data, color = "#16a34a", height = 40 }: { data: { date: string; price: number }[]; color?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Line type="monotone" dataKey="price" stroke={color} strokeWidth={1.8} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
