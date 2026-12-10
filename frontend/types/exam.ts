export type ExamStudentStatus = "active" | "inactive" | "left"
export type ExamFormStatus = "pending" | "approved"
export type MarkStatus = "draft" | "submitted" | "verified"
export type ResultStatus = "P" | "F"

export type Department = {
  id: string
  name: string
  code: string
}

export type ExamStudent = {
  id: string
  prn: string
  roll_no: string
  name: string
  email: string | null
  department_id: string
  admission_year: number
  current_year: number
  current_semester: number
  batch: string
  status: ExamStudentStatus
  phone: string | null
  photo_url: string | null
  created_at: string
  updated_at: string
  department?: Pick<Department, "id" | "name" | "code"> | null
}

export type ExamSubject = {
  id: string
  code: string
  name: string
  department_id: string
  year: number
  semester: number
  credits: number
  internal_max: number
  external_max: number
  passing_total: number
  component_wise_pass: boolean
  min_internal: number
  min_external: number
}

export type CourseSelection = {
  id: string
  student_id: string
  subject_id: string
  semester: number
  academic_year: string
}

export type ExamForm = {
  id: string
  student_id: string
  semester: number
  academic_year: string
  form_status: ExamFormStatus
  exam_seat_no: string | null
}

export type Mark = {
  id: string
  student_id: string
  subject_id: string
  semester: number
  internal: number
  external: number
  tw: number
  status: MarkStatus
  verified_at: string | null
}

export type ExamResult = {
  id: string
  student_id: string
  semester: number
  academic_year: string
  credits_attempted: number
  credits_earned: number
  sgpa: number | null
  result_status: ResultStatus
  computed_at: string
}

export type PromotionLog = {
  id: string
  student_id: string
  from_year: number
  from_semester: number
  to_year: number
  to_semester: number
  academic_year: string
  promoted_at: string
}

export type DepartmentCount = {
  department_id: string
  code: string
  name: string
  total: number
  active: number
}
