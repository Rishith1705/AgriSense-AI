export const CHART_COLORS = ["#16a34a", "#d97706", "#2563eb", "#dc2626", "#7c3aed", "#0d9488", "#db2777", "#65a30d"];

export const AXIS_PROPS = {
  stroke: "#94a3b8",
  fontSize: 12,
  tickLine: false,
  axisLine: false,
} as const;

export const GRID_PROPS = {
  stroke: "#e5efe8",
  strokeDasharray: "3 3",
  vertical: false,
} as const;

export const TOOLTIP_STYLE = {
  contentStyle: {
    borderRadius: 10,
    border: "1px solid #e2e8e4",
    boxShadow: "0 8px 24px -12px rgba(15, 40, 25, 0.25)",
    fontSize: 12,
  },
  labelStyle: { fontWeight: 600, color: "#1f2d25", marginBottom: 4 },
} as const;

export function compactINR(v: number): string {
  if (Math.abs(v) >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (Math.abs(v) >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  return `₹${Math.round(v)}`;
}

export function shortDateTick(iso: string): string {
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}
