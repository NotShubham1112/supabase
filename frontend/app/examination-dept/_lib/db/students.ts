import { getExamSupabase, requireExamSupabase } from "../supabase"
import { examDepartments, examStudents as mockStudents } from "@/components/examination-dept/exam-data"
import type {
  Department,
  DepartmentSummary,
  Student,
  StudentStatus,
  StudentWithMeta,
} from "../../_types/database"
import type { StudentFormParsed } from "../validators"
import { makeRollNo } from "../validators"

type ListStudentsParams = {
  deptSlug?: string
  year?: number
  semester?: number
  status?: StudentStatus | "all"
  query?: string
  page?: number
  pageSize?: number
}

const DEPT_SLUG_TO_CODE: Record<string, Department["code"]> = {
  "computer-science-engineering": "CSE",
  "electronics-communication": "ECE",
  "mechanical-engineering": "ME",
  "civil-engineering": "CE",
  "electrical-engineering": "EE",
}

const CODE_TO_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(DEPT_SLUG_TO_CODE).map(([slug, code]) => [code, slug]),
)

function slugifyDeptName(name: string) {
  return name.toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
}

function nowIso() {
  return new Date().toISOString()
}

// Note: mockStudents is intentionally not used for listStudents/counts; the UI shows a real empty state
// when Supabase is not configured. The mock dataset remains in exam-data.ts for other pages until migrated.
void mockStudents;
void mapMockToStudent;

function normalizeDept(row: any): Department {
  const code = String(row.code ?? "").toUpperCase() as Department["code"]
  return {
    id: String(row.id),
    code,
    name: String(row.name ?? code),
    slug: String(row.slug ?? CODE_TO_SLUG[code] ?? slugifyDeptName(String(row.name ?? code))),
  }
}

function normalizeStudent(row: any): Student {
  return {
    id: String(row.id),
    prn: String(row.prn),
    roll_no: String(row.roll_no),
    name: String(row.name),
    email: String(row.email ?? ""),
    dept_id: String(row.dept_id),
    year: Number(row.year) as 1 | 2 | 3 | 4,
    semester: Number(row.semester),
    batch: String(row.batch ?? ""),
    status: (row.status ?? "active") as StudentStatus,
    photo_url: row.photo_url ?? null,
    gender: (row.gender ?? "Other") as Student["gender"],
    contact: String(row.contact ?? ""),
    address: row.address ?? null,
    admission_year: Number(row.admission_year ?? new Date().getFullYear()),
    created_at: String(row.created_at ?? nowIso()),
  }
}

function mapMockToStudent(m: (typeof mockStudents)[number], deptIdByCode: Map<string, string>): StudentWithMeta {
  const code = DEPT_SLUG_TO_CODE[m.departmentSlug] ?? "CSE"
  const dept_id = deptIdByCode.get(code) ?? `dept_${code.toLowerCase()}`
  const yearNum = (m.yearSlug === "passout" ? 4 : Number(m.yearSlug[0])) as 1 | 2 | 3 | 4
  const sem = m.semester ?? (yearNum * 2)
  const admissionYear = Number(m.batch.split("-")[0] ?? "2024")
  const department: Department = {
    id: dept_id,
    code,
    name: m.department,
    slug: m.departmentSlug,
  }
  return {
    id: `mock_${m.rollNo}`,
    prn: m.prn,
    roll_no: m.rollNo,
    name: m.name,
    email: m.email,
    dept_id,
    year: yearNum,
    semester: sem,
    batch: m.batch,
    status: m.status === "Passout" ? "inactive" : "active",
    photo_url: null,
    gender: m.gender,
    contact: m.contact,
    address: m.address,
    admission_year: admissionYear,
    created_at: nowIso(),
    department,
  }
}

function mockDepartments(): Department[] {
  return examDepartments.map((d) => ({
    id: `dept_${d.code.toLowerCase()}`,
    code: d.code as Department["code"],
    name: d.name,
    slug: d.slug,
  }))
}

async function listDepartmentsFromDb(): Promise<Department[] | null> {
  const sb = getExamSupabase()
  if (!sb) return null
  const { data, error } = await sb.from("departments").select("*").order("name")
  if (error) throw error
  return (data ?? []).map(normalizeDept)
}

export async function listDepartmentSummaries(): Promise<DepartmentSummary[]> {
  const dbDepts = await listDepartmentsFromDb()
  const sb = getExamSupabase()

  if (sb && dbDepts) {
    const { data, error } = await sb.from("students").select("dept_id,status")
    if (error) throw error
    const rows = (data ?? []) as { dept_id: string; status: string }[]
    return dbDepts.map((d) => {
      const deptRows = rows.filter((r) => r.dept_id === d.id)
      return {
        ...d,
        total: deptRows.length,
        active: deptRows.filter((r) => r.status === "active").length,
      }
    })
  }

  // Supabase not configured: show known departments with zero counts (no mock student data).
  const depts = mockDepartments()
  return depts.map((d) => ({ ...d, total: 0, active: 0 }))
}

export async function getDepartmentBySlug(slug: string): Promise<Department | null> {
  const depts = (await listDepartmentsFromDb()) ?? mockDepartments()
  return depts.find((d) => d.slug === slug) ?? null
}

export async function listStudents(params: ListStudentsParams): Promise<{ rows: StudentWithMeta[]; total: number }> {
  const sb = getExamSupabase()
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? 50
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  if (sb) {
    let deptId: string | undefined
    if (params.deptSlug) {
      const dept = await getDepartmentBySlug(params.deptSlug)
      if (!dept) return { rows: [], total: 0 }
      deptId = dept.id
    }

    let q = sb.from("students").select("*, department:departments(*)", { count: "exact" }).order("roll_no")
    if (deptId) q = q.eq("dept_id", deptId)
    if (params.year) q = q.eq("year", params.year)
    if (params.semester) q = q.eq("semester", params.semester)
    if (params.status && params.status !== "all") q = q.eq("status", params.status)
    if (params.query?.trim()) {
      const term = `%${params.query.trim()}%`
      q = q.or(`name.ilike.${term},prn.ilike.${term},roll_no.ilike.${term},email.ilike.${term}`)
    }
    q = q.range(from, to)
    const { data, error, count } = await q
    if (error) throw error
    const rows: StudentWithMeta[] = (data ?? []).map((r: any) => ({
      ...normalizeStudent(r),
      department: normalizeDept(r.department ?? { id: r.dept_id, code: "CSE", name: "Unknown" }),
    }))
    return { rows, total: count ?? rows.length }
  }

  // Supabase not configured: no mock student data.
  return { rows: [], total: 0 }
}

export async function checkPrnUnique(prn: string, excludeId?: string): Promise<boolean> {
  const sb = getExamSupabase()
  const trimmed = prn.trim()
  if (!trimmed) return false
  if (!sb) return true // cannot check without DB; DB unique constraint enforces on insert
  let q = sb.from("students").select("id").eq("prn", trimmed).limit(1)
  if (excludeId) q = q.neq("id", excludeId)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []).length === 0
}

async function nextSequence(deptId: string, year: number, semester: number): Promise<number> {
  const sb = getExamSupabase()
  if (!sb) throw new Error("Supabase not configured.")
  const { data, error } = await sb
    .from("students")
    .select("roll_no")
    .eq("dept_id", deptId)
    .eq("year", year)
    .eq("semester", semester)
  if (error) throw error
  let max = 0
  for (const row of data ?? []) {
    const m = String((row as any).roll_no ?? "").match(/-(\d+)$/)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return max + 1
}

export async function createStudent(input: StudentFormParsed): Promise<StudentWithMeta> {
  const sb = requireExamSupabase()
  const isUnique = await checkPrnUnique(input.prn)
  if (!isUnique) throw new Error("PRN already exists. PRN must be unique.")

  const seq = await nextSequence(input.dept_id, input.year, input.semester)
  const roll_no = makeRollNo(input.dept_code, input.year, input.semester, seq)

  const payload = {
    prn: input.prn.trim(),
    roll_no,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    dept_id: input.dept_id,
    year: input.year,
    semester: input.semester,
    batch: input.batch,
    status: input.status,
    photo_url: input.photo_url || null,
    gender: input.gender,
    contact: input.contact.trim(),
    address: input.address?.trim() || null,
    admission_year: input.admission_year,
  }

  const { data, error } = await sb
    .from("students")
    .insert(payload)
    .select("*, department:departments(*)")
    .single()
  if (error) throw error
  return {
    ...normalizeStudent(data),
    department: normalizeDept((data as any).department ?? { id: input.dept_id, code: input.dept_code, name: input.dept_code }),
  }
}

export async function updateStudent(id: string, input: StudentFormParsed): Promise<StudentWithMeta> {
  const sb = requireExamSupabase()
  const unique = await checkPrnUnique(input.prn, id)
  if (!unique) throw new Error("PRN already exists. PRN must be unique.")

  // PRN and department are immutable identity fields; we do not update them.
  const payload = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    year: input.year,
    semester: input.semester,
    batch: input.batch,
    status: input.status,
    photo_url: input.photo_url || null,
    gender: input.gender,
    contact: input.contact.trim(),
    address: input.address?.trim() || null,
    admission_year: input.admission_year,
  }

  const { data, error } = await sb
    .from("students")
    .update(payload)
    .eq("id", id)
    .select("*, department:departments(*)")
    .single()
  if (error) throw error
  return {
    ...normalizeStudent(data),
    department: normalizeDept((data as any).department ?? { id: input.dept_id, code: input.dept_code, name: input.dept_code }),
  }
}

export async function softDeleteStudent(id: string): Promise<void> {
  const sb = requireExamSupabase()
  // Block if marks exist.
  const { data: marks, error: marksErr } = await sb.from("marks").select("id").eq("student_id", id).limit(1)
  if (marksErr) throw marksErr
  if ((marks ?? []).length > 0) {
    throw new Error("Cannot deactivate student: marks already exist for this student.")
  }
  const { error } = await sb.from("students").update({ status: "inactive" }).eq("id", id)
  if (error) throw error
}

export type BulkImportRow = {
  row: number
  data: Record<string, string>
  errors: string[]
  parsed?: StudentFormParsed
}

export async function bulkInsertStudents(rows: StudentFormParsed[]): Promise<{ inserted: number; skipped: number; errors: string[] }> {
  const sb = requireExamSupabase()
  let inserted = 0
  let skipped = 0
  const errors: string[] = []

  for (const input of rows) {
    const unique = await checkPrnUnique(input.prn)
    if (!unique) {
      skipped++
      errors.push(`PRN ${input.prn}: duplicate (skipped)`)
      continue
    }
    try {
      await createStudent(input)
      inserted++
    } catch (e) {
      skipped++
      errors.push(`PRN ${input.prn}: ${e instanceof Error ? e.message : "Insert failed"}`)
    }
  }

  return { inserted, skipped, errors }
}

export async function promoteStudents(params: {
  dept_id: string
  from_year: number
  from_semester: number
  to_year: number
  to_semester: number
  academic_year: string
}): Promise<{ promoted: number; blocked: number; message: string }> {
  const sb = requireExamSupabase()

  // prerequisite: previous semester result exists and status = P
  const { data: candidates, error: cErr } = await sb
    .from("students")
    .select("id,name,prn,roll_no")
    .eq("dept_id", params.dept_id)
    .eq("year", params.from_year)
    .eq("semester", params.from_semester)
    .eq("status", "active")
  if (cErr) throw cErr
  const list = (candidates ?? []) as { id: string; name: string; prn: string; roll_no: string }[]
  if (list.length === 0) return { promoted: 0, blocked: 0, message: "No active students found for the selected cohort." }

  const ids = list.map((s) => s.id)
  const { data: results, error: rErr } = await sb
    .from("results")
    .select("student_id,result_status")
    .in("student_id", ids)
    .eq("semester", params.from_semester)
  if (rErr) throw rErr
  const passed = new Set(
    ((results ?? []) as any[]).filter((r) => r.result_status === "P").map((r) => String(r.student_id)),
  )

  const promotable = list.filter((s) => passed.has(s.id))
  const blocked = list.length - promotable.length
  if (promotable.length === 0) {
    return {
      promoted: 0,
      blocked,
      message: "No students eligible for promotion. Previous semester result must exist with status P.",
    }
  }

  const now = nowIso()
  const { error: upErr } = await sb
    .from("students")
    .update({ year: params.to_year, semester: params.to_semester })
    .in("id", promotable.map((s) => s.id))
  if (upErr) throw upErr

  const logs = promotable.map((s) => ({
    student_id: s.id,
    from_semester: params.from_semester,
    to_semester: params.to_semester,
    from_year: params.from_year,
    to_year: params.to_year,
    academic_year: params.academic_year,
    promoted_at: now,
  }))
  const { error: logErr } = await sb.from("promotion_log").insert(logs)
  if (logErr) throw logErr

  return {
    promoted: promotable.length,
    blocked,
    message:
      blocked > 0
        ? `Promoted ${promotable.length} student(s). ${blocked} blocked (missing passing result).`
        : `Promoted ${promotable.length} student(s).`,
  }
}
