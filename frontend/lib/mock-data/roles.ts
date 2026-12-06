export type Role = "Principal" | "Administrator" | "Faculty" | "Accountant"

export const roles: Role[] = ["Principal", "Administrator", "Faculty", "Accountant"]

export const roleDescriptions: Record<Role, string> = {
  Principal: "Institutional oversight and decision-making",
  Administrator: "Operations and academic administration",
  Faculty: "Teaching, attendance, and assessments",
  Accountant: "Fees, collections, and financial reports",
}

export const roleStorageKey = "ybit-role"

export function getStoredRole(): Role {
  if (typeof window === "undefined") return "Principal"
  const v = window.localStorage.getItem(roleStorageKey)
  return (roles as string[]).includes(v ?? "") ? (v as Role) : "Principal"
}
