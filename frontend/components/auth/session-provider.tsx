"use client"

import * as React from "react"
import type { Session } from "@/lib/types/erp"
import type { UiRole } from "@/lib/auth/roles"
import { uiRole as toUiRole } from "@/lib/auth/roles"

type Ctx = { session: Session; uiRole: UiRole }

const SessionContext = React.createContext<Ctx | null>(null)

export function SessionProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const value = React.useMemo(() => ({ session, uiRole: toUiRole(session.primaryRole) }), [session])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const ctx = React.useContext(SessionContext)
  if (!ctx) throw new Error("useSession must be used within SessionProvider")
  return ctx
}

export function useRole() {
  const { uiRole } = useSession()
  return { role: uiRole, setRole: (_: UiRole) => {} }
}
