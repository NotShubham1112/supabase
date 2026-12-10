import { createClient } from "@/lib/supabase/client"
import type { SupabaseClient } from "@supabase/supabase-js"

export type DbClient = SupabaseClient<any, "public", any>

/**
 * Single Supabase browser client for the examination module.
 * Returns null when NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are not set.
 * All DB access in /examination-dept goes through this and /_lib/db/* query functions,
 * so swapping to a backend API later only touches this layer.
 */
export function getExamSupabase(): DbClient | null {
  return createClient() as DbClient | null
}

export function requireExamSupabase(): DbClient {
  const client = getExamSupabase()
  if (!client) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to frontend/.env.local.",
    )
  }
  return client
}
