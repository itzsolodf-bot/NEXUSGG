"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "./config";

let browser: SupabaseClient | null = null;

/** Browser Supabase client, or null when the project runs in local/guest mode. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  if (!browser) browser = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return browser;
}
