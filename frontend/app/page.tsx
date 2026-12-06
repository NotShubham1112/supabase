"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { getStoredRole } from "@/lib/mock-data/roles"
import { getDefaultRoute } from "@/lib/erp/navigation"

export default function Home() {
  const router = useRouter()

  React.useEffect(() => {
    router.replace(getDefaultRoute(getStoredRole()))
  }, [router])

  return null
}
