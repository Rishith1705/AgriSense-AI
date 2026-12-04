"use client";

import { LogIn, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

/** Header account control. Renders nothing when sign-in is not configured. */
export function UserMenu() {
  const { user, loading, configured, signOut } = useAuth();
  if (!configured || loading) return null;

  if (!user) {
    return (
      <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <LogIn /> Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden items-center gap-1.5 text-sm text-muted-foreground md:inline-flex" title={user.email ?? undefined}>
        <UserRound className="size-4" />
        <span className="max-w-[180px] truncate">{user.email}</span>
      </span>
      <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
        <LogOut />
        <span className="hidden sm:inline">Sign out</span>
      </Button>
    </div>
  );
}
