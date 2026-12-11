import type { Student, StudentEnrollment } from "@/lib/types/erp"
import type { Database } from "@/types/database"

type StudentStatusDb = Database["public"]["Enums"]["student_status"]
type EnrollmentStatusDb = Database["public"]["Enums"]["enrollment_status"]

export function studentStatusFromDb(s: string | null | undefined): Student["status"] {
  switch (s) {
    case "inactive":
    case "discontinued":
      return "Inactive"
    case "graduated":
      return "Graduated"
    case "withdrawn":
      return "Withdrawn"
    case "active":
    default:
      return "Active"
  }
}

export function studentStatusToDb(s: Student["status"]): StudentStatusDb {
  switch (s) {
    case "Inactive":
      return "inactive"
    case "Graduated":
      return "graduated"
    case "Withdrawn":
      return "withdrawn"
    case "Active":
    default:
      return "active"
  }
}

export function enrollmentStatusFromDb(s: string | null | undefined): StudentEnrollment["status"] {
  switch (s) {
    case "promoted":
      return "Promoted"
    case "completed":
      return "Completed"
    case "withdrawn":
    case "discontinued":
      return "Withdrawn"
    case "enrolled":
    default:
      return "Enrolled"
  }
}

export function enrollmentStatusToDb(s: StudentEnrollment["status"]): EnrollmentStatusDb {
  switch (s) {
    case "Promoted":
      return "promoted"
    case "Completed":
      return "completed"
    case "Withdrawn":
      return "withdrawn"
    case "Enrolled":
    default:
      return "enrolled"
  }
}
