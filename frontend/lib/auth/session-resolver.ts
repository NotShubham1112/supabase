import type { SupabaseClient } from "@supabase/supabase-js"
import type { Session, UserRoleCode } from "@/lib/types/erp"
import { primaryRole, ROLE_PRECEDENCE } from "./roles"

type ProfileRow = {
  id: string
  email: string
  full_name: string | null
  status: string
  user_roles: Array<{ expires_at: string | null; roles: { code: string } | null }>
}

const VALID_ROLE_CODES = new Set<UserRoleCode>(ROLE_PRECEDENCE)

function isActiveAssignment(expiresAt: string | null, now: number): boolean {
  if (!expiresAt) return true
  const exp = Date.parse(expiresAt)
  return Number.isFinite(exp) && exp > now
}

export async function resolveSessionFromUser(
  supabase: SupabaseClient,
  userId: string,
): Promise<Session | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,status,user_roles!user_roles_user_id_fkey(expires_at,roles(code))")
    .eq("id", userId)
    .maybeSingle()
  if (error || !data) return null
  const profile = data as unknown as ProfileRow
  if (profile.status !== "active") return null

  const now = Date.now()
  const roles = Array.from(
    new Set(
      (profile.user_roles ?? [])
        .filter((ur) => ur.roles?.code && isActiveAssignment(ur.expires_at, now))
        .map((ur) => ur.roles!.code as UserRoleCode)
        .filter((code) => VALID_ROLE_CODES.has(code)),
    ),
  )
  if (roles.length === 0) return null

  return {
    userId: profile.id,
    email: profile.email,
    fullName: profile.full_name ?? profile.email,
    roles,
    primaryRole: primaryRole(roles),
  }
}
