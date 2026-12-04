import { ArrowRight, BadgeCheck, CloudSun, Database, Leaf, LineChart, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { NAV_ITEMS } from "@/components/layout/nav";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SOURCES = [
  { icon: Database, title: "data.gov.in · Agmarknet", text: "Daily mandi prices (min, max, modal) from the Government of India open data platform." },
  { icon: CloudSun, title: "Open-Meteo", text: "Observed and forecast weather — temperature, rainfall, wind and humidity." },
  { icon: Sparkles, title: "Google Gemini", text: "AI-written market analysis, with a transparent rule-based engine as fallback." },
  { icon: ShieldCheck, title: "Supabase", text: "Optional PostgreSQL storage for price history, risk assessments and reports." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/settings" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>
            Setup
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>
            Sign in
          </Link>
          <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
            Open dashboard <ArrowRight />
          </Link>
        </nav>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_50%_-10%,oklch(0.92_0.07_150),transparent)]" aria-hidden />
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-xs font-medium text-emerald-800 shadow-sm">
            <Leaf className="size-3.5" /> Agriculture Market &amp; Risk Intelligence Platform
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-balance sm:text-6xl">
            Smarter Markets. <span className="text-primary">Safer Harvests.</span> Better Decisions.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            AgriSense AI brings mandi prices, weather risk, transport costs and AI-powered market analysis into one dashboard for
            farmers, FPOs and agri-traders.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
              Launch dashboard <ArrowRight />
            </Link>
            <Link href="/market-intelligence" className={buttonVariants({ size: "lg", variant: "outline" })}>
              <LineChart /> Explore mandi prices
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Works instantly in demo mode — clearly labelled demonstration data is used until you add your API keys.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-tight">Eight modules, one decision workflow</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span className="grid size-10 place-items-center rounded-lg bg-accent text-primary">
                <item.icon className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold">{item.label}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                Open <ArrowRight className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Built on open, trustworthy data</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Every number shows where it came from. Live data is marked live; demonstration data is always labelled and never
              presented as real market prices.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              {["Secure server-side API keys", "Works without any credentials (demo mode)", "Deploys to Vercel with zero servers to manage"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <BadgeCheck className="size-4 text-primary" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {SOURCES.map((s) => (
              <div key={s.title} className="rounded-xl border p-5">
                <s.icon className="size-5 text-primary" />
                <h3 className="mt-3 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <Logo />
        <p>Smarter Markets. Safer Harvests. Better Decisions.</p>
        <p className="text-xs">Decision support only — verify prices with your local mandi before trading.</p>
      </footer>
    </div>
  );
}
