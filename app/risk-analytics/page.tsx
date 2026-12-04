import type { Metadata } from "next";
import { RiskAnalyticsView } from "@/components/risk/risk-analytics-view";

export const metadata: Metadata = { title: "Risk Analytics" };

export default function RiskAnalyticsPage() {
  return <RiskAnalyticsView />;
}
