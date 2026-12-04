import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  change,
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  change?: number | null;
  tone?: "default" | "success" | "warning" | "danger";
  className?: string;
}) {
  const toneClass = {
    default: "bg-accent text-primary",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    danger: "bg-red-100 text-red-700",
  }[tone];

  return (
    <Card className={cn("gap-3 py-4", className)}>
      <div className="flex items-start justify-between gap-3 px-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight break-words tabular-nums">{value}</p>
        </div>
        {Icon && (
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", toneClass)} aria-hidden>
            <Icon className="size-5" />
          </span>
        )}
      </div>
      {(sub !== undefined || change !== undefined) && (
        <div className="flex items-center gap-2 px-4 text-xs text-muted-foreground">
          {change !== undefined && change !== null && <ChangeIndicator value={change} />}
          {sub}
        </div>
      )}
    </Card>
  );
}

export function ChangeIndicator({ value, suffix = "%" }: { value: number; suffix?: string }) {
  const up = value > 0.05;
  const down = value < -0.05;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums",
        up && "bg-emerald-50 text-emerald-700",
        down && "bg-red-50 text-red-700",
        !up && !down && "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {up ? "+" : ""}
      {value.toFixed(1)}
      {suffix}
    </span>
  );
}
