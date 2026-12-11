import type { UserRoleCode } from "@/lib/types/erp"

export type Permission =
  | "students.read"
  | "students.write"
  | "students.import"
  | "academics.write"
  | "faculty.write"
  | "timetable.write"
  | "attendance.write"
  | "exams.write"
  | "results.publish"
  | "fees.write"
  | "fees.post"
  | "announcements.write"
  | "documents.upload"
  | "documents.delete"
  | "users.manage"
  | "reports.read"
  | "audit.read"

const PERMISSIONS: Record<Permission, readonly UserRoleCode[]> = {
  "students.read": [
    "SUPER_ADMIN",
    "ADMINISTRATOR",
    "PRINCIPAL",
    "ACCOUNTANT",
    "EXAMINATION_OFFICER",
    "FACULTY",
  ],
  "students.write": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "students.import": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "academics.write": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "faculty.write": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "timetable.write": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "attendance.write": ["SUPER_ADMIN", "ADMINISTRATOR", "FACULTY"],
  "exams.write": ["SUPER_ADMIN", "ADMINISTRATOR", "EXAMINATION_OFFICER"],
  "results.publish": ["SUPER_ADMIN", "ADMINISTRATOR", "EXAMINATION_OFFICER"],
  "fees.write": ["SUPER_ADMIN", "ADMINISTRATOR", "ACCOUNTANT"],
  "fees.post": ["SUPER_ADMIN", "ADMINISTRATOR", "ACCOUNTANT"],
  "announcements.write": ["SUPER_ADMIN", "ADMINISTRATOR", "PRINCIPAL"],
  "documents.upload": [
    "SUPER_ADMIN",
    "ADMINISTRATOR",
    "FACULTY",
    "ACCOUNTANT",
    "EXAMINATION_OFFICER",
  ],
  "documents.delete": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "users.manage": ["SUPER_ADMIN", "ADMINISTRATOR"],
  "reports.read": [
    "SUPER_ADMIN",
    "ADMINISTRATOR",
    "PRINCIPAL",
    "ACCOUNTANT",
    "EXAMINATION_OFFICER",
  ],
  "audit.read": ["SUPER_ADMIN", "ADMINISTRATOR", "PRINCIPAL"],
}

export function can(roles: readonly UserRoleCode[], permission: Permission): boolean {
  const allowed = PERMISSIONS[permission]
  return roles.some((role) => allowed.includes(role))
}
