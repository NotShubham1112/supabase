import { createClient } from "@/lib/supabase/client"
import { hasSupabaseEnv } from "@/lib/erp/utils"

export function getDb() {
  if (!hasSupabaseEnv()) throw new Error("Supabase is not configured.")
  return createClient()
}

export type Db = ReturnType<typeof getDb>
