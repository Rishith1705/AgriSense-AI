import { Sprout } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, inverted = false, showTagline = false }: { className?: string; inverted?: boolean; showTagline?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "grid size-9 place-items-center rounded-xl shadow-sm",
          inverted ? "bg-sidebar-primary text-sidebar" : "bg-primary text-primary-foreground",
        )}
        aria-hidden
      >
        <Sprout className="size-5" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className={cn("text-base font-bold tracking-tight", inverted ? "text-white" : "text-foreground")}>
          AgriSense <span className={inverted ? "text-sidebar-primary" : "text-primary"}>AI</span>
        </span>
        {showTagline && (
          <span className={cn("text-[11px]", inverted ? "text-sidebar-muted" : "text-muted-foreground")}>Market &amp; Risk Intelligence</span>
        )}
      </span>
    </div>
  );
}
