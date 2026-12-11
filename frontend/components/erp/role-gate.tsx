"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useSession } from "@/components/auth/session-provider"
import { can } from "@/lib/auth/permissions"
import { defaultRouteFor, uiRole } from "@/lib/auth/roles"
import type { Permission } from "@/lib/auth/permissions"
import type { UiRole } from "@/lib/auth/roles"

export function RoleGate({
  allow,
  permission,
  children,
}: {
  allow?: UiRole[]
  permission?: Permission
  children: React.ReactNode
}) {
  const { session } = useSession()
  const router = useRouter()
  const current = uiRole(session.primaryRole)
  const allowed = permission ? can(session.roles, permission) : allow ? allow.includes(current) : true

  React.useEffect(() => {
    if (!allowed) router.replace(defaultRouteFor(session.primaryRole))
  }, [allowed, router, session.primaryRole])

  if (!allowed) return null
  return <>{children}</>
}
