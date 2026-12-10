export type DeptCode = "CSE" | "ECE" | "ME" | "CE" | "EE"

export type Department = {
  id: string
  code: DeptCode
  name: string
  slug: string
}

export type StudentStatus = "active" | "inactive" | "left"

export type Student = {
  id: string
  prn: string
  roll_no: string
  name: string
  email: string
  dept_id: string
  year: 1 | 2 | 3 | 4
  semester: number
  batch: string
  status: StudentStatus
  photo_url: string | null
  gender: "Male" | "Female" | "Other"
  contact: string
  address: string | null
  admission_year: number
  created_at: string
}

export type Subject = {
  id: string
  code: string
  name: string
  dept_id: string
  year: number
  semester: number
  credits: number
  internal_max: number
  external_max: number
  passing_total: number
  component_wise_pass: boolean
  min_internal: number | null
  min_external: number | null
}

export type CourseSelection = {
  id: string
  student_id: string
  subject_id: string
  semester: number
  academic_year: string
}

export type ExamFormStatus = "pending" | "approved"
export type ExamForm = {
  id: string
  student_id: string
  semester: number
  academic_year: string
  form_status: ExamFormStatus
  exam_seat_no: string | null
}

export type ExamRoom = { id: string; room_no: string; capacity: number }
export type SeatAllotment = {
  id: string
  exam_form_id: string
  room_id: string
  seat_no: string
  exam_session: string
}

export type MarksStatus = "draft" | "submitted" | "verified"
export type Marks = {
  id: string
  student_id: string
  subject_id: string
  semester: number
  internal: number | null
  external: number | null
  tw: number | null
  entered_by: string | null
  status: MarksStatus
  verified_by: string | null
  verified_at: string | null
}

export type ResultStatus = "P" | "F"
export type Result = {
  id: string
  student_id: string
  semester: number
  sgpa: number | null
  credits_attempted: number
  credits_earned: number
  result_status: ResultStatus
  computed_at: string
}

export type ResultSubject = {
  id: string
  result_id: string
  subject_id: string
  grade: string
  credits_earned: number
  passed: boolean
}

export type PromotionLog = {
  id: string
  student_id: string
  from_semester: number
  to_semester: number
  academic_year: string
  promoted_at: string
  from_year: number
  to_year: number
}

export type StudentWithMeta = Student & {
  department: Department
  has_marks?: boolean
}

export type DepartmentSummary = Department & {
  total: number
  active: number
}
