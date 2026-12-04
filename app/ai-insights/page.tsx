import type { Metadata } from "next";
import { AiInsightsView } from "@/components/insights/ai-insights-view";

export const metadata: Metadata = { title: "AI Market Insights" };

export default function AiInsightsPage() {
  return <AiInsightsView />;
}
