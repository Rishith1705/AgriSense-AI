"use client";

import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { WeatherDay } from "@/types";
import { AXIS_PROPS, GRID_PROPS, TOOLTIP_STYLE, shortDateTick } from "./chart-theme";

/** Observed + forecast temperatures (lines) and rainfall (bars). */
export function WeatherChart({ days, height = 300 }: { days: WeatherDay[]; height?: number }) {
  const firstForecast = days.find((d) => !d.observed)?.date;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={days} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey="date" tickFormatter={shortDateTick} minTickGap={16} {...AXIS_PROPS} />
        <YAxis yAxisId="temp" width={40} unit="°" {...AXIS_PROPS} />
        <YAxis yAxisId="rain" orientation="right" width={44} unit="mm" {...AXIS_PROPS} />
        <Tooltip
          {...TOOLTIP_STYLE}
          labelFormatter={(l) => {
            const d = days.find((x) => x.date === l);
            return `${shortDateTick(String(l))}${d ? (d.observed ? " · observed" : " · forecast") : ""}`;
          }}
          formatter={(v, name) => {
            const n = String(name);
            return [n.includes("Rain") ? `${Number(v).toFixed(1)} mm` : `${Number(v).toFixed(1)} °C`, n];
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {firstForecast && (
          <ReferenceLine x={firstForecast} yAxisId="temp" stroke="#64748b" strokeDasharray="4 4" label={{ value: "Forecast →", position: "insideTopLeft", fontSize: 11, fill: "#475569" }} />
        )}
        <Bar yAxisId="rain" dataKey="precipitation" name="Rainfall" fill="#60a5fa" radius={[4, 4, 0, 0]} maxBarSize={22} />
        <Line yAxisId="temp" type="monotone" dataKey="tempMax" name="Max temp" stroke="#ea580c" strokeWidth={2} dot={{ r: 2 }} />
        <Line yAxisId="temp" type="monotone" dataKey="tempMin" name="Min temp" stroke="#0d9488" strokeWidth={2} dot={{ r: 2 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
