import { Database, FlaskConical, Radio, Route, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { DataSource } from "@/types";

const META: Record<DataSource, { label: string; variant: "success" | "warning" | "info" | "secondary"; Icon: typeof Radio }> = {
  "data.gov.in": { label: "Live · data.gov.in", variant: "success", Icon: Radio },
  supabase: { label: "Stored history · Supabase", variant: "info", Icon: Database },
  "open-meteo": { label: "Live · Open-Meteo", variant: "success", Icon: Radio },
  osrm: { label: "Road route · OSRM", variant: "info", Icon: Route },
  estimate: { label: "Estimated distance", variant: "secondary", Icon: Ruler },
  demo: { label: "Demo data", variant: "warning", Icon: FlaskConical },
};

export function SourceBadge({ source, label }: { source: DataSource; label?: string }) {
  const m = META[source];
  return (
    <Badge variant={m.variant} title={source === "demo" ? "Synthetic demonstration data, not real market prices" : undefined}>
      <m.Icon aria-hidden />
      {label ? `${label}: ` : ""}
      {m.label}
    </Badge>
  );
}

/** Prominent notice used whenever demonstration or fallback data is on screen. */
export function DataNotice({ source, notice }: { source: DataSource; notice?: string }) {
  if (!notice) return null;
  return (
    <Alert variant={source === "demo" ? "warning" : "info"}>
      <FlaskConical />
      <AlertTitle>{source === "demo" ? "Demonstration data" : "Data notice"}</AlertTitle>
      <AlertDescription>
        <p>{notice}</p>
      </AlertDescription>
    </Alert>
  );
}
