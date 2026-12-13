"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { SUPABASE_KEY as key, SUPABASE_URL as url } from "./env";

let client: SupabaseClient | null | undefined;

/** Browser Supabase client, or null when the project isn't connected yet. */
export function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  client = url && key ? createBrowserClient(url, key) : null;
  return client;
}
