import { redirect } from "next/navigation"
import { getSession } from "./session"
import { canAccessArea, defaultRouteFor, type AppArea } from "./roles"
import { can, type Permission } from "./permissions"
import type { Session } from "@/lib/types/erp"

export async function requireArea(area: AppArea): Promise<Session> {
  const session = await getSession()
  if (!session) redirect("/login")
  if (!canAccessArea(session.roles, area)) redirect(defaultRouteFor(session.primaryRole))
  return session
}

export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await getSession()
  if (!session) redirect("/login")
  if (!can(session.roles, permission)) redirect(defaultRouteFor(session.primaryRole))
  return session
}
