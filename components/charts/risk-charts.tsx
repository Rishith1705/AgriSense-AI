"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { riskColor } from "@/components/shared/risk-badge";
import { formatINR } from "@/lib/utils";
import type { RiskFactor } from "@/types";
import { AXIS_PROPS, CHART_COLORS, GRID_PROPS, TOOLTIP_STYLE } from "./chart-theme";

/** Semicircular 0-100 gauge drawn in SVG. */
export function RiskGauge({ score, label, size = 200 }: { score: number; label?: string; size?: number }) {
  const s = Math.max(0, Math.min(100, score));
  const r = 80;
  const cx = 100;
  const cy = 95;
  const circumference = Math.PI * r;
  const color = riskColor(s);
  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 200 110" width={size} height={size * 0.55} role="img" aria-label={`${label ?? "Risk score"}: ${Math.round(s)} out of 100`}>
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#e8f0eb" strokeWidth={16} strokeLinecap="round" />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={`${(s / 100) * circumference} ${circumference}`}
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
        <text x={cx} y={cy - 18} textAnchor="middle" fontSize="34" fontWeight="700" fill="#1f2d25">
          {Math.round(s)}
        </text>
        <text x={cx} y={cy + 2} textAnchor="middle" fontSize="11" fill="#64748b">
          out of 100
        </text>
      </svg>
      {label && <p className="mt-1 text-sm font-medium text-muted-foreground">{label}</p>}
    </div>
  );
}

/** Horizontal bars for individual risk factors, coloured by severity. */
export function RiskFactorChart({ factors, height }: { factors: RiskFactor[]; height?: number }) {
  const data = factors.map((f) => ({ name: f.label, score: f.score, detail: f.detail }));
  return (
    <ResponsiveContainer width="100%" height={height ?? Math.max(160, data.length * 42)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
        <CartesianGrid {...GRID_PROPS} horizontal={false} vertical />
        <XAxis type="number" domain={[0, 100]} {...AXIS_PROPS} />
        <YAxis type="category" dataKey="name" width={150} {...AXIS_PROPS} tick={{ fill: "#334155", fontSize: 12 }} />
        <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: "#f0f7f2" }} formatter={(v) => [`${v} / 100`, "Risk score"]} />
        <Bar dataKey="score" radius={[0, 6, 6, 0]} maxBarSize={22}>
          {data.map((d) => (
            <Cell key={d.name} fill={riskColor(d.score)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Radar of the three risk components. */
export function RiskRadar({ market, weather, logistics, height = 280 }: { market: number; weather: number; logistics: number; height?: number }) {
  const data = [
    { axis: "Market", score: market },
    { axis: "Weather", score: weather },
    { axis: "Logistics", score: logistics },
  ];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#dbe7df" />
        <PolarAngleAxis dataKey="axis" tick={{ fill: "#334155", fontSize: 12 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} angle={90} />
        <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [`${v} / 100`, "Risk score"]} />
        <Radar dataKey="score" stroke="#16a34a" fill="#16a34a" fillOpacity={0.28} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/** Donut chart for a cost breakdown. */
export function CostBreakdownChart({ items, height = 260 }: { items: { name: string; value: number }[]; height?: number }) {
  const data = items.filter((i) => i.value > 0);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Tooltip {...TOOLTIP_STYLE} formatter={(v, n) => [formatINR(Number(v)), String(n)]} />
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="none">
          {data.map((d, i) => (
            <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}
