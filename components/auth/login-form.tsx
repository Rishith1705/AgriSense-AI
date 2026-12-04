"use client";

import { Info, Loader2, LogIn, LogOut, MailCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/layout/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { errorMessage } from "@/lib/utils";

type Mode = "signin" | "signup";

export function LoginForm() {
  const router = useRouter();
  const { user, loading, configured, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.push("/dashboard");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/login` },
        });
        if (error) throw error;
        if (data.session) router.push("/dashboard");
        else setNotice("Account created. Check your inbox and confirm your email address, then sign in.");
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-green-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Link href="/" aria-label="AgriSense AI home">
            <Logo />
          </Link>
          <p className="text-sm text-muted-foreground">Smarter Markets. Safer Harvests. Better Decisions.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{user ? "You are signed in" : mode === "signin" ? "Sign in" : "Create an account"}</CardTitle>
            <CardDescription>
              Signing in is optional. Every module works without an account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!configured ? (
              <Alert variant="info">
                <Info />
                <AlertTitle>Sign-in is not configured</AlertTitle>
                <AlertDescription>
                  <p>
                    This deployment runs without accounts. To enable Supabase Auth, set{" "}
                    <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then rebuild.
                  </p>
                </AlertDescription>
              </Alert>
            ) : loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Checking session...
              </div>
            ) : user ? (
              <div className="space-y-4">
                <p className="text-sm">
                  Signed in as <span className="font-medium">{user.email}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => router.push("/dashboard")}>Go to dashboard</Button>
                  <Button variant="outline" onClick={signOut}>
                    <LogOut /> Sign out
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Tabs<Mode>
                  ariaLabel="Sign in or sign up"
                  value={mode}
                  onValueChange={(m) => {
                    setMode(m);
                    setError(null);
                    setNotice(null);
                  }}
                  items={[
                    { value: "signin", label: "Sign in" },
                    { value: "signup", label: "Sign up" },
                  ]}
                  className="w-full [&>button]:flex-1"
                />
                <form onSubmit={onSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      minLength={mode === "signup" ? 8 : undefined}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    {mode === "signup" && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
                  </div>
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  {notice && (
                    <Alert variant="success">
                      <MailCheck />
                      <AlertDescription>{notice}</AlertDescription>
                    </Alert>
                  )}
                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy ? <Loader2 className="animate-spin" /> : mode === "signin" ? <LogIn /> : <UserPlus />}
                    {mode === "signin" ? "Sign in" : "Create account"}
                  </Button>
                </form>
              </>
            )}
            <Link href="/dashboard" className={buttonVariants({ variant: "ghost", className: "w-full" })}>
              Continue without an account
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
