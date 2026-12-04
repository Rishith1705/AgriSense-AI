import { Badge } from "@/components/ui/badge";
import type { RiskLevel } from "@/types";

export const RISK_COLORS: Record<RiskLevel, string> = {
  Low: "#16a34a",
  Moderate: "#d97706",
  High: "#ea580c",
  Severe: "#dc2626",
};

export function riskColor(score: number): string {
  if (score < 30) return RISK_COLORS.Low;
  if (score < 55) return RISK_COLORS.Moderate;
  if (score < 75) return RISK_COLORS.High;
  return RISK_COLORS.Severe;
}

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const variant = level === "Low" ? "success" : level === "Moderate" ? "warning" : "danger";
  return (
    <Badge variant={variant}>
      {level} risk{score !== undefined ? ` · ${score}` : ""}
    </Badge>
  );
}
