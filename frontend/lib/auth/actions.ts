"use server"

import { redirect } from "next/navigation"
import { connection } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { defaultRouteFor } from "./roles"
import { resolveSessionFromUser } from "./session-resolver"

export type AuthState = { error?: string } | undefined

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) return { error: "Enter a valid email and password." }

  const supabase = await createClient()
  if (!supabase) return { error: "Authentication is not configured." }

  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { error: "Invalid email or password." }

  await connection()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const session = user ? await resolveSessionFromUser(supabase, user.id) : null
  if (!session) {
    await supabase.auth.signOut()
    return { error: "Your account does not have an active role." }
  }

  redirect(defaultRouteFor(session.primaryRole))
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  if (supabase) await supabase.auth.signOut()
  redirect("/login")
}
