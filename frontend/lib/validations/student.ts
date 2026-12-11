import { z } from "zod"

const optionalString = z.string().optional().or(z.literal(""))

export const studentCreateSchema = z.object({
  prn: z.string().min(1, "PRN is required"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  admissionDate: z.string().min(1, "Admission date is required"),
  admissionAcademicYearId: z.string().min(1, "Academic year is required"),
  admissionDepartmentId: z.string().min(1, "Department is required"),
  admissionCourseId: z.string().min(1, "Course is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: optionalString,
  middleName: optionalString,
  gender: z.enum(["male", "female", "other"]).optional().or(z.literal("")),
  dateOfBirth: optionalString,
  address: optionalString,
  guardianName: optionalString,
  guardianRelationship: optionalString,
  guardianPhone: optionalString,
  guardianEmail: z.string().email().optional().or(z.literal("")),
  guardianAddress: optionalString,
  semester: z.coerce.number().int().min(1).optional(),
  academicYearId: optionalString,
  courseId: optionalString,
  sectionId: optionalString,
  rollNumber: optionalString,
  status: z.enum(["Active", "Inactive", "Graduated", "Withdrawn"]).optional(),
})

export const studentUpdateSchema = studentCreateSchema.partial().extend({
  id: z.string().min(1, "Student id is required"),
})

export type StudentCreateInput = z.infer<typeof studentCreateSchema>
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>
