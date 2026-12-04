import type { Metadata } from "next";
import { LogisticsView } from "@/components/logistics/logistics-view";

export const metadata: Metadata = { title: "Logistics Intelligence" };

export default function LogisticsPage() {
  return <LogisticsView />;
}
