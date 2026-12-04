import type { Metadata } from "next";
import { CropRiskView } from "@/components/crop-risk/crop-risk-view";

export const metadata: Metadata = { title: "Crop Risk Intelligence" };

export default function CropRiskPage() {
  return <CropRiskView />;
}
