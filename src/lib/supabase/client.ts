"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null | undefined;

/** Browser Supabase client, or null when the project isn't connected yet. */
export function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  client = url && key ? createBrowserClient(url, key) : null;
  return client;
}
