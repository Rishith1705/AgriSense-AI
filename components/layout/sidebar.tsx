"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { NAV_ITEMS } from "./nav";

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary",
              active
                ? "bg-sidebar-accent text-white shadow-sm"
                : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-white",
            )}
          >
            <Icon className={cn("size-[18px]", active ? "text-sidebar-primary" : "text-sidebar-muted group-hover:text-white")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center px-5">
        <Link href="/" onClick={onNavigate} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary">
          <Logo inverted showTagline />
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted/80">Modules</p>
        <SidebarNav onNavigate={onNavigate} />
      </div>
      <div className="border-t border-sidebar-border p-4">
        <p className="text-xs leading-relaxed text-sidebar-muted">
          Smarter Markets. Safer Harvests.
          <br />
          Better Decisions.
        </p>
      </div>
    </div>
  );
}
