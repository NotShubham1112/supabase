import "server-only"
import { createClient } from "@supabase/supabase-js"
import { serviceRoleEnv } from "./env"

export function createAdminClient() {
  const { url, key } = serviceRoleEnv()
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
