import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { publicEnv } from "./env"

let client: SupabaseClient | undefined

export function createClient() {
  if (client) return client
  const { url, key } = publicEnv()
  client = createBrowserClient(url, key)
  return client
}
