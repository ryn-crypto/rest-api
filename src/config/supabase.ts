import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env.js";

let supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!env.supabaseConfigured) {
    return null;
  }

  if (!supabase) {
    supabase = createClient(env.SUPABASE_URL!, env.SUPABASE_ANON_KEY!);
  }

  return supabase;
}
