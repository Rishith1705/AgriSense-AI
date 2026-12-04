"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client used ONLY for optional sign-in (Supabase Auth).
 *
 * It uses the public "anon" key, which Supabase designs to be shipped to
 * browsers: data access is still governed by Row Level Security. The
 * service-role key is never used here (see services/supabase.ts, server-only).
 *
 * NEXT_PUBLIC_* values are inlined at build time, so they must be referenced
 * literally. Returns null when sign-in is not configured (demo mode).
 */
let client: SupabaseClient | null | undefined;

export function getBrowserSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  client = url && anonKey ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
  return client;
}

export const authConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
