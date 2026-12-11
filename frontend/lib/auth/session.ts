import { cache } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { createClient } from "@/lib/supabase/server"
import type { Session } from "@/lib/types/erp"
import { resolveSessionFromUser } from "./session-resolver"

export const getSession = cache(async (): Promise<Session | null> => {
  await connection()
  const supabase = await createClient()
  if (!supabase) return null
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  return resolveSessionFromUser(supabase, user.id)
})

export async function requireSession(): Promise<Session> {
  const session = await getSession()
  if (!session) redirect("/login")
  return session
}
