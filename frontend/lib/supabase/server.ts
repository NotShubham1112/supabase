import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { cache } from "react"
import { publicEnv } from "./env"

export async function createClient() {
  let env: { url: string; key: string }
  try {
    env = publicEnv()
  } catch {
    return null
  }
  const cookieStore = await cookies()
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Server Component cookie writes are ignored; proxy handles refresh.
        }
      },
    },
  })
}

export const getUser = cache(async () => {
  const supabase = await createClient()
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data.user
})
