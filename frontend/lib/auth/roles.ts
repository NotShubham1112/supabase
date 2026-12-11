import type { UserRoleCode } from "@/lib/types/erp"

export const ROLE_LABELS: Record<UserRoleCode, string> = {
  SUPER_ADMIN: "Super Admin",
  PRINCIPAL: "Principal",
  ADMINISTRATOR: "Administrator",
  FACULTY: "Faculty",
  ACCOUNTANT: "Accountant",
  EXAMINATION_OFFICER: "Examination Officer",
  STUDENT: "Student",
}

export const ROLE_PRECEDENCE: readonly UserRoleCode[] = [
  "SUPER_ADMIN",
  "PRINCIPAL",
  "ADMINISTRATOR",
  "ACCOUNTANT",
  "EXAMINATION_OFFICER",
  "FACULTY",
  "STUDENT",
]

export type UiRole =
  | "Principal"
  | "Administrator"
  | "Faculty"
  | "Accountant"
  | "ExaminationOfficer"
  | "Student"

export type AppArea = "dashboard" | "accountant" | "examination" | "student"

const AREA_ROLES: Record<AppArea, readonly UserRoleCode[]> = {
  dashboard: [
    "SUPER_ADMIN",
    "PRINCIPAL",
    "ADMINISTRATOR",
    "FACULTY",
    "ACCOUNTANT",
    "EXAMINATION_OFFICER",
  ],
  accountant: ["ACCOUNTANT", "PRINCIPAL", "ADMINISTRATOR", "SUPER_ADMIN"],
  examination: ["EXAMINATION_OFFICER", "ADMINISTRATOR", "SUPER_ADMIN"],
  student: ["STUDENT", "SUPER_ADMIN"],
}

export function primaryRole(roles: readonly UserRoleCode[]): UserRoleCode {
  for (const role of ROLE_PRECEDENCE) {
    if (roles.includes(role)) return role
  }
  return "STUDENT"
}

export function uiRole(role: UserRoleCode): UiRole {
  switch (role) {
    case "SUPER_ADMIN":
    case "ADMINISTRATOR":
      return "Administrator"
    case "PRINCIPAL":
      return "Principal"
    case "FACULTY":
      return "Faculty"
    case "ACCOUNTANT":
      return "Accountant"
    case "EXAMINATION_OFFICER":
      return "ExaminationOfficer"
    case "STUDENT":
      return "Student"
  }
}

export function defaultRouteFor(role: UserRoleCode): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "PRINCIPAL":
      return "/principal-dashboard"
    case "ADMINISTRATOR":
      return "/principal-dashboard/students"
    case "FACULTY":
      return "/principal-dashboard/timetable"
    case "ACCOUNTANT":
      return "/accountant-dashboard"
    case "EXAMINATION_OFFICER":
      return "/examination-dashboard"
    case "STUDENT":
      return "/student-dashboard"
  }
}

export function areaRoles(area: AppArea): readonly UserRoleCode[] {
  return AREA_ROLES[area]
}

export function canAccessArea(roles: readonly UserRoleCode[], area: AppArea): boolean {
  const allowed = AREA_ROLES[area]
  return roles.some((role) => allowed.includes(role))
}
