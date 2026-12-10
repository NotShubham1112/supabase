import { z } from "zod"

export const DEPT_CODES = ["CSE", "ECE", "ME", "CE", "EE"] as const
export const STUDENT_STATUSES = ["active", "inactive", "left"] as const
export const GENDERS = ["Male", "Female", "Other"] as const

export const studentStatusSchema = z.enum(STUDENT_STATUSES)
export const genderSchema = z.enum(GENDERS)

const currentYear = new Date().getFullYear()

export const studentFormSchema = z
  .object({
    prn: z
      .string()
      .trim()
      .min(3, "PRN is required")
      .max(32, "PRN is too long")
      .regex(/^[A-Za-z0-9-]+$/, "PRN may contain letters, numbers, and hyphens"),
    name: z.string().trim().min(2, "Full name is required").max(120, "Name is too long"),
    email: z.string().trim().email("Enter a valid email").max(160),
    dept_id: z.string().trim().min(1, "Department is required"),
    dept_code: z.enum(DEPT_CODES),
    admission_year: z
      .number({ message: "Admission year is required" })
      .int()
      .min(2000)
      .max(currentYear + 1),
    year: z.coerce.number().int().min(1).max(4) as z.ZodType<1 | 2 | 3 | 4>,
    semester: z.coerce.number().int().min(1).max(8),
    batch: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{4}$/, "Batch must be in format YYYY-YYYY (e.g. 2025-2029)"),
    status: studentStatusSchema.default("active"),
    gender: genderSchema,
    contact: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
    address: z.string().trim().max(300).optional().or(z.literal("")),
    photo_url: z.string().trim().url("Must be a valid URL").optional().or(z.literal("")),
  })
  .superRefine((v, ctx) => {
    const expectedSemesters: Record<number, number[]> = { 1: [1, 2], 2: [3, 4], 3: [5, 6], 4: [7, 8] }
    const allowed = expectedSemesters[v.year] ?? []
    if (!allowed.includes(v.semester)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["semester"],
        message: `Semester must be ${allowed.join(" or ")} for year ${v.year}`,
      })
    }
    const expectedBatchEnd = v.admission_year + 4
    const expectedBatch = `${v.admission_year}-${expectedBatchEnd}`
    if (v.batch !== expectedBatch) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["batch"],
        message: `Batch should be ${expectedBatch} for admission year ${v.admission_year}`,
      })
    }
  })

export type StudentFormValues = z.input<typeof studentFormSchema>
export type StudentFormParsed = z.output<typeof studentFormSchema>

export const studentUpdateSchema = studentFormSchema.extend({
  id: z.string().min(1),
})
export type StudentUpdateValues = z.input<typeof studentUpdateSchema>

export const studentCsvRowSchema = z.object({
  prn: z.string().trim().min(3),
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  dept_code: z.enum(DEPT_CODES),
  admission_year: z.coerce.number().int().min(2000).max(currentYear + 1),
  year: z.coerce.number().int().min(1).max(4),
  semester: z.coerce.number().int().min(1).max(8),
  batch: z.string().trim().regex(/^\d{4}-\d{4}$/),
  status: z.enum(STUDENT_STATUSES).default("active"),
  gender: z.enum(GENDERS),
  contact: z.string().trim().regex(/^[6-9]\d{9}$/),
  address: z.string().trim().optional().default(""),
})

export type StudentCsvRow = z.input<typeof studentCsvRowSchema>

export function semesterForYear(year: number): number[] {
  return ({ 1: [1, 2], 2: [3, 4], 3: [5, 6], 4: [7, 8] } as Record<number, number[]>)[year] ?? [1]
}

export function batchForAdmissionYear(admissionYear: number): string {
  return `${admissionYear}-${admissionYear + 4}`
}

export function makeRollNo(deptCode: string, year: number, semester: number, sequence: number): string {
  return `${deptCode}-${year}S${semester}-${String(sequence).padStart(2, "0")}`
}
