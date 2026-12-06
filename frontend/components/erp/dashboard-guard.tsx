"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/components/erp/role-context"
import { getDefaultRoute } from "@/lib/erp/navigation"

export default function DashboardRoleGuard({ children }: { children: React.ReactNode }) {
  const { role } = useRole()
  const router = useRouter()
  React.useEffect(() => {
    if (role !== "Principal") router.replace(getDefaultRoute(role))
  }, [role, router])
  if (role !== "Principal") return null
  return <>{children}</>
}
