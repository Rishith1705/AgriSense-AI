import {
  BarChart3,
  BrainCircuit,
  CloudSunRain,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Truck,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", description: "Prices, trends, weather and risk at a glance", icon: LayoutDashboard },
  { href: "/market-intelligence", label: "Market Intelligence", description: "Search mandi prices and compare markets", icon: BarChart3 },
  { href: "/ai-insights", label: "AI Market Insights", description: "Trend, volatility and selling recommendations", icon: BrainCircuit },
  { href: "/crop-risk", label: "Crop Risk", description: "Weather-driven crop risk and prevention", icon: CloudSunRain },
  { href: "/logistics", label: "Logistics", description: "Transport cost and net selling value", icon: Truck },
  { href: "/risk-analytics", label: "Risk Analytics", description: "Combined market, weather and logistics risk", icon: ShieldAlert },
  { href: "/reports", label: "Reports", description: "Export CSV and PDF reports", icon: FileText },
  { href: "/settings", label: "Settings", description: "Preferences and API configuration", icon: Settings },
];
