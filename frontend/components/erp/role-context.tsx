"use client"

import * as React from "react"
import { type Role, getStoredRole, roleStorageKey } from "@/lib/mock-data/roles"

type Ctx = { role: Role; setRole: (r: Role) => void }
const RoleContext = React.createContext<Ctx>({ role: "Principal", setRole: () => {} })

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = React.useState<Role>(() => {
    if (typeof window === "undefined") return "Principal"
    return getStoredRole()
  })
  const setRole = React.useCallback((r: Role) => {
    window.localStorage.setItem(roleStorageKey, r)
    setRoleState(r)
  }, [])
  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>
}

export function useRole() {
  return React.useContext(RoleContext)
}
