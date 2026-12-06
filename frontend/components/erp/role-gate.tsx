"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/components/erp/role-context"
import { getDefaultRoute } from "@/lib/erp/navigation"

export function RoleGate({ allow, children }: { allow: Array<"Principal" | "Administrator" | "Faculty" | "Accountant">; children: React.ReactNode }) {
  const { role } = useRole()
  const router = useRouter()
  const allowed = allow.includes(role)
  React.useEffect(() => {
    if (!allowed) router.replace(getDefaultRoute(role))
  }, [allowed, role, router])
  if (!allowed) return null
  return <>{children}</>
}
