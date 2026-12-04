"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (v: T) => void;
  items: { value: T; label: React.ReactNode }[];
  className?: string;
  ariaLabel?: string;
}

/** Segmented tab list (controlled). Content is rendered by the caller. */
export function Tabs<T extends string>({ value, onValueChange, items, className, ariaLabel }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={cn("inline-flex h-9 items-center rounded-lg bg-muted p-1 text-muted-foreground", className)}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={value === item.value}
          onClick={() => onValueChange(item.value)}
          className={cn(
            "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            value === item.value ? "bg-card text-foreground shadow-sm" : "hover:text-foreground",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
