import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "AgriSense AI – Agriculture Market & Risk Intelligence",
    template: "%s · AgriSense AI",
  },
  description:
    "AgriSense AI helps farmers, FPOs and traders track mandi prices, analyse market trends, monitor crop weather risk, plan logistics and make better selling decisions.",
  applicationName: "AgriSense AI",
  keywords: ["agriculture", "mandi prices", "Agmarknet", "crop risk", "weather", "logistics", "India", "AI"],
};

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
