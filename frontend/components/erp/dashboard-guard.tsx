"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useSession } from "@/components/auth/session-provider"
import { defaultRouteFor, uiRole } from "@/lib/auth/roles"

export default function DashboardRoleGuard({ children }: { children: React.ReactNode }) {
  const { session } = useSession()
  const router = useRouter()
  const role = uiRole(session.primaryRole)
  const allowed = role === "Principal" || role === "Administrator"

  React.useEffect(() => {
    if (!allowed) router.replace(defaultRouteFor(session.primaryRole))
  }, [allowed, router, session.primaryRole])

  if (!allowed) return null
  return <>{children}</>
}
