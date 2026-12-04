import type { Metadata } from "next";
import { MarketIntelligenceView } from "@/components/market/market-intelligence-view";

export const metadata: Metadata = { title: "Market Intelligence" };

export default function MarketIntelligencePage() {
  return <MarketIntelligenceView />;
}
