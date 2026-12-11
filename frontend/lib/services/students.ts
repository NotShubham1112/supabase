import type { Db } from "./client"
import { friendlyError } from "./errors"
import { enrollmentStatusFromDb, studentStatusFromDb, studentStatusToDb } from "./mappers"
import type { Student, StudentEnrollment } from "@/lib/types/erp"

export type StudentListParams = {
  query?: string
  department?: string
  course?: string
  academicYear?: string
  academicYearId?: string
  status?: Student["status"] | "all"
  page?: number
  pageSize?: number
}

export type StudentProfile = Student & { enrollments: StudentEnrollment[] }

export type StudentSaveInput = {
  id?: string
  studentId: string
  prn?: string
  firstName: string
  middleName?: string
  lastName: string
  email?: string
  phone?: string
  gender?: "Male" | "Female" | "Other"
  dateOfBirth?: string
  address?: string
  departmentId: string
  department?: string
  courseId: string
  course?: string
  semester: number
  division?: string
  rollNumber?: string
  academicYearId: string
  academicYear?: string
  admissionDate: string
  status: Student["status"]
  guardianName?: string
  guardianRelationship?: string
  guardianPhone?: string
  guardianEmail?: string
  guardianAddress?: string
}

type VStudent = {
  student_id: string
  prn: string
  first_name: string
  middle_name: string | null
  last_name: string
  full_name: string
  email: string | null
  phone: string | null
  photo_url: string | null
  current_status: string
  enrollment_id: string | null
  academic_year_id: string | null
  semester_id: string | null
  course_id: string | null
  section_id: string | null
  roll_number: string | null
  enrollment_status: string | null
  course_name: string | null
  department_name: string | null
  division: string | null
  semester_number: number | null
}

function g(s: string | null | undefined): "Male" | "Female" | "Other" {
  if (s === "male") return "Male"
  if (s === "female") return "Female"
  return "Other"
}
function gDb(s: StudentSaveInput["gender"]): "male" | "female" | "other" | null {
  if (s === "Male") return "male"
  if (s === "Female") return "female"
  if (s === "Other") return "other"
  return null
}
function relDb(s?: string): "father" | "mother" | "guardian" | "other" {
  const v = (s ?? "").trim().toLowerCase()
  if (v === "father") return "father"
  if (v === "mother") return "mother"
  if (v === "guardian") return "guardian"
  return "other"
}
function fullName(first: string, middle?: string | null, last?: string) {
  return [first, middle, last].filter(Boolean).join(" ")
}

function mapStudent(row: VStudent): Student {
  return {
    id: row.student_id,
    studentId: row.prn,
    prn: row.prn,
    firstName: row.first_name ?? "",
    middleName: row.middle_name ?? undefined,
    lastName: row.last_name ?? "",
    email: row.email ?? "",
    phone: row.phone ?? "",
    gender: "Other",
    dateOfBirth: "",
    address: "",
    department: row.department_name ?? "",
    course: row.course_name ?? "",
    semester: Number(row.semester_number ?? 1),
    division: row.division ?? undefined,
    rollNumber: row.roll_number ?? undefined,
    academicYear: "",
    academicYearId: row.academic_year_id ?? "",
    courseId: row.course_id ?? "",
    admissionDate: "",
    status: studentStatusFromDb(row.current_status),
    guardianName: "",
    guardianRelationship: "",
    guardianPhone: "",
    guardianEmail: "",
    guardianAddress: "",
  }
}

export async function listStudents(db: Db, p: StudentListParams): Promise<{ rows: Student[]; total: number }> {
  const page = Math.max(1, p.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, p.pageSize ?? 10))
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let q = db.from("v_students_current").select("*", { count: "exact" })
  if (p.query?.trim()) {
    const term = `%${p.query.trim()}%`
    q = q.or(`prn.ilike.${term},first_name.ilike.${term},last_name.ilike.${term},full_name.ilike.${term},email.ilike.${term}`)
  }
  if (p.department && p.department !== "all") q = q.eq("department_name", p.department)
  if (p.course && p.course !== "all") q = q.eq("course_name", p.course)
  if (p.status && p.status !== "all") q = q.eq("current_status", studentStatusToDb(p.status))

  if (p.academicYearId && p.academicYearId !== "all") q = q.eq("academic_year_id", p.academicYearId)

  q = q.order("prn", { ascending: true }).range(from, to)
  const { data, error, count } = await q
  if (error) throw new Error(friendlyError(error, "Failed to load students."))

  const rows = ((data ?? []) as unknown as VStudent[]).map(mapStudent)

  // fill academic year names for visible rows (small set) and gender/dob/admission not in view
  const ayIds = Array.from(new Set(rows.map((r) => r.academicYearId).filter(Boolean))) as string[]
  const ids = rows.map((r) => r.id)
  if (ids.length > 0) {
    const [ayRes, stuRes] = await Promise.all([
      ayIds.length ? db.from("academic_years").select("id,name").in("id", ayIds) : Promise.resolve({ data: [] as any[] }),
      db.from("students").select("id,gender,date_of_birth,admission_date,admission_department_id").in("id", ids),
    ])
    const ayById = new Map<string, string>(((ayRes as any).data ?? []).map((a: any) => [a.id, a.name]))
    const stuById = new Map<string, any>(((stuRes as any).data ?? []).map((s: any) => [s.id, s]))
    for (const r of rows) {
      r.academicYear = ayById.get(r.academicYearId ?? "") ?? ""
      const s = stuById.get(r.id)
      if (s) {
        r.gender = g(s.gender)
        r.dateOfBirth = s.date_of_birth ?? ""
        r.admissionDate = s.admission_date ?? ""
        r.departmentId = s.admission_department_id ?? ""
      }
    }
  }

  let filtered = rows
  let total = count ?? rows.length
  if (p.academicYear && p.academicYear !== "all" && !p.academicYearId) {
    filtered = rows.filter((r) => r.academicYear === p.academicYear)
    total = filtered.length < rows.length ? filtered.length : total
  }

  return { rows: filtered, total }
}

export async function getStudent(db: Db, id: string): Promise<StudentProfile | null> {
  const [stuRes, addrRes, guardRes, enrRes, ayRes] = await Promise.all([
    db.from("students").select("id,prn,first_name,middle_name,last_name,email,phone,gender,date_of_birth,admission_date,admission_department_id,admission_course_id,admission_academic_year_id,current_status").eq("id", id).maybeSingle(),
    db.from("student_addresses").select("line1,line2,city,district,state,postal_code,country,address_type").eq("student_id", id).order("is_primary", { ascending: false }).limit(1).maybeSingle(),
    db.from("guardians").select("full_name,relation,phone,email,occupation").eq("student_id", id).order("is_primary", { ascending: false }).limit(1).maybeSingle(),
    db.from("student_enrollments").select("id,student_id,academic_year_id,course_id,semester_id,section_id,roll_number,status,semesters!inner(number),courses(name),academic_years(name),class_sections(division)").eq("student_id", id).order("enrolled_on", { ascending: false }).limit(20),
    db.from("v_students_current").select("department_name,course_name,division,semester_number,roll_number,academic_year_id,course_id").eq("student_id", id).maybeSingle(),
  ])
  if (stuRes.error) throw new Error(friendlyError(stuRes.error, "Failed to load student."))
  if (!stuRes.data) return null
  const s = stuRes.data as any
  const v = (ayRes.data ?? null) as any
  const addr = (addrRes.data ?? null) as any
  const guard = (guardRes.data ?? null) as any

  const enrollments: StudentEnrollment[] = ((enrRes.data ?? []) as any[]).map((e) => ({
    id: e.id,
    studentId: e.student_id,
    academicYearId: e.academic_year_id,
    academicYear: e.academic_years?.name ?? "",
    courseId: e.course_id,
    course: e.courses?.name ?? v?.course_name ?? "",
    semester: Number(e.semesters?.number ?? 1),
    division: e.class_sections?.division ?? undefined,
    rollNumber: e.roll_number ?? undefined,
    status: enrollmentStatusFromDb(e.status),
  }))

  const address = addr ? [addr.line1, addr.line2, addr.city, addr.district, addr.state, addr.postal_code].filter(Boolean).join(", ") : ""

  const [deptRes, courseRes, ayNameRes] = await Promise.all([
    s.admission_department_id ? db.from("departments").select("id,name").eq("id", s.admission_department_id).maybeSingle() : Promise.resolve({ data: null as any }),
    s.admission_course_id ? db.from("courses").select("id,name").eq("id", s.admission_course_id).maybeSingle() : Promise.resolve({ data: null as any }),
    s.admission_academic_year_id ? db.from("academic_years").select("id,name").eq("id", s.admission_academic_year_id).maybeSingle() : Promise.resolve({ data: null as any }),
  ])
  const dep = (deptRes as any).data
  const course = (courseRes as any).data
  const ay = (ayNameRes as any).data

  return {
    id: s.id,
    studentId: s.prn,
    prn: s.prn,
    firstName: s.first_name ?? "",
    middleName: s.middle_name ?? undefined,
    lastName: s.last_name ?? "",
    email: s.email ?? "",
    phone: s.phone ?? "",
    gender: g(s.gender),
    dateOfBirth: s.date_of_birth ?? "",
    address,
    departmentId: s.admission_department_id ?? "",
    department: dep?.name ?? v?.department_name ?? "",
    courseId: s.admission_course_id ?? "",
    course: course?.name ?? v?.course_name ?? "",
    semester: Number(v?.semester_number ?? enrollments[0]?.semester ?? 1),
    division: v?.division ?? enrollments[0]?.division,
    rollNumber: v?.roll_number ?? enrollments[0]?.rollNumber,
    academicYearId: s.admission_academic_year_id ?? "",
    academicYear: ay?.name ?? "",
    admissionDate: s.admission_date ?? "",
    status: studentStatusFromDb(s.current_status),
    guardianName: guard?.full_name ?? "",
    guardianRelationship: guard?.relation ?? "",
    guardianPhone: guard?.phone ?? "",
    guardianEmail: guard?.email ?? "",
    guardianAddress: "",
    enrollments,
  }
}

async function resolveSection(db: Db, params: { academicYearId: string; courseId: string; semester: number; division?: string }) {
  const { data: sem, error: semErr } = await db
    .from("semesters")
    .select("id,course_id,academic_year_id,number")
    .eq("academic_year_id", params.academicYearId)
    .eq("course_id", params.courseId)
    .eq("number", params.semester)
    .maybeSingle()
  if (semErr) throw new Error(friendlyError(semErr, "Failed to resolve semester."))
  if (!sem) throw new Error("No semester record found for the selected academic year, course, and semester number. Create the semester first.")
  const division = (params.division || "A").trim().toUpperCase()
  const { data: sec, error: secErr } = await db
    .from("class_sections")
    .select("id,division,semester_id,course_id")
    .eq("semester_id", (sem as any).id)
    .eq("course_id", params.courseId)
    .eq("division", division)
    .maybeSingle()
  if (secErr) throw new Error(friendlyError(secErr, "Failed to resolve section."))
  if (!sec) throw new Error(`No section ${division} exists for the selected semester. Create the class section first.`)
  return { semesterId: (sem as any).id as string, sectionId: (sec as any).id as string, division }
}

export async function createStudent(db: Db, input: StudentSaveInput): Promise<string> {
  const prn = (input.prn || input.studentId).trim()
  if (!prn) throw new Error("PRN / Student ID is required.")
  if (!input.firstName.trim() || !input.lastName.trim()) throw new Error("First and last name are required.")
  if (!input.departmentId || !input.courseId || !input.academicYearId) throw new Error("Department, course, and academic year are required.")

  let enrollment: any = null
  if (input.courseId && input.academicYearId && input.semester) {
    const resolved = await resolveSection(db, { academicYearId: input.academicYearId, courseId: input.courseId, semester: input.semester, division: input.division })
    enrollment = {
      academic_year_id: input.academicYearId,
      course_id: input.courseId,
      semester_id: resolved.semesterId,
      section_id: resolved.sectionId,
      roll_number: (input.rollNumber || prn).trim(),
      status: "enrolled",
    }
  }

  const payload = {
    p_student: {
      prn,
      first_name: input.firstName.trim(),
      middle_name: input.middleName?.trim() || null,
      last_name: input.lastName.trim(),
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      gender: gDb(input.gender),
      date_of_birth: input.dateOfBirth || null,
      admission_date: input.admissionDate || new Date().toISOString().slice(0, 10),
      admission_academic_year_id: input.academicYearId,
      admission_department_id: input.departmentId,
      admission_course_id: input.courseId,
      current_status: studentStatusToDb(input.status),
    },
    p_address: input.address?.trim()
      ? { address_type: "permanent", line1: input.address.trim(), city: "NA", state: "NA", country: "India", is_primary: true }
      : null,
    p_guardian: input.guardianName?.trim() && input.guardianPhone?.trim()
      ? { relation: relDb(input.guardianRelationship), full_name: input.guardianName.trim(), phone: input.guardianPhone.trim(), email: input.guardianEmail?.trim() || null, is_primary: true }
      : null,
    p_enrollment: enrollment,
  }

  const { data, error } = await db.rpc("create_student_with_enrollment", payload as any)
  if (error) throw new Error(friendlyError(error, "Failed to create student."))
  return String(data)
}

export async function updateStudent(db: Db, id: string, input: StudentSaveInput): Promise<void> {
  const prn = (input.prn || input.studentId).trim()
  if (!prn) throw new Error("PRN / Student ID is required.")
  const { error } = await db.from("students").update({
    prn,
    first_name: input.firstName.trim(),
    middle_name: input.middleName?.trim() || null,
    last_name: input.lastName.trim(),
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    gender: gDb(input.gender),
    date_of_birth: input.dateOfBirth || null,
    admission_date: input.admissionDate || null,
    admission_academic_year_id: input.academicYearId || null,
    admission_department_id: input.departmentId || null,
    admission_course_id: input.courseId || null,
    current_status: studentStatusToDb(input.status),
  } as any).eq("id", id)
  if (error) throw new Error(friendlyError(error, "Failed to update student."))

  // best-effort guardian/address upsert when provided (admin RLS)
  if (input.guardianName?.trim() && input.guardianPhone?.trim()) {
    const { data: existing } = await db.from("guardians").select("id").eq("student_id", id).eq("is_primary", true).maybeSingle()
    const payload = {
      student_id: id,
      relation: relDb(input.guardianRelationship),
      full_name: input.guardianName.trim(),
      phone: input.guardianPhone.trim(),
      email: input.guardianEmail?.trim() || null,
      is_primary: true,
    } as any
    if ((existing as any)?.id) await db.from("guardians").update(payload).eq("id", (existing as any).id)
    else await db.from("guardians").insert(payload)
  }
  if (input.address?.trim()) {
    const { data: existing } = await db.from("student_addresses").select("id").eq("student_id", id).eq("address_type", "permanent").maybeSingle()
    const payload = { student_id: id, address_type: "permanent" as const, line1: input.address.trim(), city: "NA", state: "NA", country: "India", is_primary: true } as any
    if ((existing as any)?.id) await db.from("student_addresses").update(payload).eq("id", (existing as any).id)
    else await db.from("student_addresses").insert(payload)
  }
}

export async function setStudentStatus(db: Db, id: string, status: Student["status"]): Promise<void> {
  const { error } = await db.from("students").update({ current_status: studentStatusToDb(status) } as any).eq("id", id)
  if (error) throw new Error(friendlyError(error, "Failed to update student status."))
}

export async function promoteStudent(db: Db, input: { studentId: string; academicYearId: string; courseId: string; semester: number; division: string; rollNumber: string }) {
  const resolved = await resolveSection(db, input)
  const { data, error } = await db.rpc("promote_student", {
    p_student_id: input.studentId,
    p_academic_year_id: input.academicYearId,
    p_semester_id: resolved.semesterId,
    p_section_id: resolved.sectionId,
    p_roll_number: input.rollNumber.trim(),
    p_remarks: "Promoted via ERP",
  } as any)
  if (error) throw new Error(friendlyError(error, "Failed to promote student."))
  return String(data)
}

export async function transferStudent(db: Db, input: { studentId: string; academicYearId: string; courseId: string; semester: number; division: string; rollNumber: string }) {
  const resolved = await resolveSection(db, input)
  const { data, error } = await db.rpc("transfer_student", {
    p_student_id: input.studentId,
    p_academic_year_id: input.academicYearId,
    p_semester_id: resolved.semesterId,
    p_section_id: resolved.sectionId,
    p_roll_number: input.rollNumber.trim(),
    p_course_id: input.courseId,
    p_remarks: "Transferred via ERP",
  } as any)
  if (error) throw new Error(friendlyError(error, "Failed to transfer student."))
  return String(data)
}

export async function changeDivision(db: Db, input: { enrollmentId?: string; studentId: string; academicYearId: string; courseId: string; semester: number; division: string; rollNumber?: string }) {
  const resolved = await resolveSection(db, input)
  // update latest/current enrollment for this student+semester if no enrollmentId
  let enrollmentId = input.enrollmentId
  if (!enrollmentId) {
    const { data } = await db.from("student_enrollments").select("id").eq("student_id", input.studentId).eq("semester_id", resolved.semesterId).order("created_at", { ascending: false }).limit(1).maybeSingle()
    enrollmentId = (data as any)?.id
  }
  if (!enrollmentId) {
    // fallback: update latest enrollment overall
    const { data } = await db.from("student_enrollments").select("id").eq("student_id", input.studentId).order("created_at", { ascending: false }).limit(1).maybeSingle()
    enrollmentId = (data as any)?.id
  }
  if (!enrollmentId) throw new Error("No enrollment record found to update.")
  const { error } = await db.from("student_enrollments").update({ section_id: resolved.sectionId, roll_number: (input.rollNumber || "").trim() || undefined } as any).eq("id", enrollmentId)
  if (error) throw new Error(friendlyError(error, "Failed to change division."))
}

export async function listLookup(db: Db) {
  const [dept, course, ay] = await Promise.all([
    db.from("departments").select("id,name,code,status").order("name"),
    db.from("courses").select("id,name,code,department_id,status").order("name"),
    db.from("academic_years").select("id,name,start_date,end_date,is_active").order("start_date", { ascending: false }),
  ])
  if (dept.error) throw new Error(friendlyError(dept.error, "Failed to load departments."))
  if (course.error) throw new Error(friendlyError(course.error, "Failed to load courses."))
  if (ay.error) throw new Error(friendlyError(ay.error, "Failed to load academic years."))
  return {
    departments: (dept.data ?? []) as any[],
    courses: (course.data ?? []) as any[],
    academicYears: (ay.data ?? []) as any[],
  }
}