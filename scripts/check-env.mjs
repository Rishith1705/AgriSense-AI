#!/usr/bin/env node
/**
 * Reports which optional integrations are configured, without printing secret values.
 * Usage: npm run check-env   (reads .env.local / .env if present)
 */
import { existsSync, readFileSync } from "node:fs";

for (const file of [".env.local", ".env"]) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const has = (k) => Boolean(process.env[k]?.trim());
const checks = [
  ["Live mandi prices (data.gov.in)", has("DATA_GOV_IN_API_KEY"), "DATA_GOV_IN_API_KEY"],
  ["Gemini AI insights", has("GEMINI_API_KEY"), "GEMINI_API_KEY"],
  ["Supabase storage", (has("SUPABASE_URL") || has("NEXT_PUBLIC_SUPABASE_URL")) && has("SUPABASE_SERVICE_ROLE_KEY"), "SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY"],
  ["Optional sign-in (Supabase Auth)", has("NEXT_PUBLIC_SUPABASE_URL") && has("NEXT_PUBLIC_SUPABASE_ANON_KEY"), "NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY"],
  ["OSRM road routing", has("OSRM_BASE_URL"), "OSRM_BASE_URL"],
  ["Open-Meteo weather", true, "(no key needed)"],
];

console.log("\nAgriSense AI - integration check\n");
for (const [name, ok, vars] of checks) {
  console.log(`  ${ok ? "[x]" : "[ ]"} ${name.padEnd(34)} ${ok ? "configured" : `not set (${vars})`}`);
}
const leaked = Object.keys(process.env).filter((k) => k.startsWith("NEXT_PUBLIC_") && /KEY|SECRET|TOKEN/.test(k) && k !== "NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (leaked.length) {
  console.warn(`\n  WARNING: these NEXT_PUBLIC_ variables look like secrets and would be exposed to browsers: ${leaked.join(", ")}`);
}
console.log(`\nMode: ${has("DATA_GOV_IN_API_KEY") ? "LIVE market data" : "DEMO (labelled demonstration prices)"}\n`);
