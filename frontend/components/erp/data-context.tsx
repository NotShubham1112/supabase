"use client"

import * as React from "react"
import {
  studentsSeed, facultySeed, departmentsSeed, coursesSeed, subjectsSeed, academicYearsSeed,
  timetableSeed, attendanceSeed, examinationsSeed, examSchedulesSeed, resultsSeed, feeStructuresSeed, studentFeeLedgerSeed, paymentsSeed,
  announcementsSeed, documentsSeed, usersSeed, studentEnrollmentsSeed,
  type Student, type Faculty, type Department, type Course, type Subject, type AcademicYear,
  type TimetableEntry, type AttendanceRecord, type Examination, type ExaminationSubjectSchedule, type Result, type FeeStructure, type Payment,
  type Announcement, type DocumentRecord, type UserRecord, type StudentEnrollment, type StudentFeeLedger,
} from "@/lib/mock-data"
import { createClient } from "@/lib/supabase/client"
import { hasSupabaseEnv } from "@/lib/erp/utils"

function uid(prefix: string) { return `${prefix}-${Math.random().toString(36).slice(2, 9)}` }

export type Store = {
  students: Student[]; setStudents: React.Dispatch<React.SetStateAction<Student[]>>
  faculty: Faculty[]; setFaculty: React.Dispatch<React.SetStateAction<Faculty[]>>
  departments: Department[]; setDepartments: React.Dispatch<React.SetStateAction<Department[]>>
  courses: Course[]; setCourses: React.Dispatch<React.SetStateAction<Course[]>>
  subjects: Subject[]; setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>
  academicYears: AcademicYear[]; setAcademicYears: React.Dispatch<React.SetStateAction<AcademicYear[]>>
  timetable: TimetableEntry[]; setTimetable: React.Dispatch<React.SetStateAction<TimetableEntry[]>>
  attendance: AttendanceRecord[]; setAttendance: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>
  examinations: Examination[]; setExaminations: React.Dispatch<React.SetStateAction<Examination[]>>
  examSchedules: ExaminationSubjectSchedule[]; setExamSchedules: React.Dispatch<React.SetStateAction<ExaminationSubjectSchedule[]>>
  results: Result[]; setResults: React.Dispatch<React.SetStateAction<Result[]>>
  feeStructures: FeeStructure[]; setFeeStructures: React.Dispatch<React.SetStateAction<FeeStructure[]>>
  studentFeeLedger: StudentFeeLedger[]; setStudentFeeLedger: React.Dispatch<React.SetStateAction<StudentFeeLedger[]>>
  payments: Payment[]; setPayments: React.Dispatch<React.SetStateAction<Payment[]>>
  announcements: Announcement[]; setAnnouncements: React.Dispatch<React.SetStateAction<Announcement[]>>
  documents: DocumentRecord[]; setDocuments: React.Dispatch<React.SetStateAction<DocumentRecord[]>>
  users: UserRecord[]; setUsers: React.Dispatch<React.SetStateAction<UserRecord[]>>
  studentEnrollments: StudentEnrollment[]; setStudentEnrollments: React.Dispatch<React.SetStateAction<StudentEnrollment[]>>
  uid: (p: string) => string
}

const Ctx = React.createContext<Store | null>(null)

type DeptRow = { id: string; code: string; name: string; status: string | null }
type CourseRow = { id: string; code: string; name: string; department_id: string; degree_type: string; duration_years: number; total_semesters: number; status: string | null }
type AyRow = { id: string; name: string; start_date: string; end_date: string }
type FacultyRow = { id: string; employee_id: string; first_name: string; middle_name: string | null; last_name: string; email: string | null; phone: string | null; department_id: string; designation: string | null; qualification: string | null; specialization: string | null; joining_date: string | null; employment_type: string | null; status: string | null }
type StudentRow = { id: string; prn: string; first_name: string; middle_name: string | null; last_name: string; email: string | null; phone: string | null; gender: string | null; date_of_birth: string | null; admission_date: string | null; admission_department_id: string; admission_course_id: string; admission_academic_year_id: string; current_status: string | null }

function statusOf(s: string | null | undefined): "Active" | "Inactive" { return s === "inactive" ? "Inactive" : "Active" }
function genderOf(g: string | null | undefined): "Male" | "Female" | "Other" { if (g === "male") return "Male"; if (g === "female") return "Female"; return "Other" }
function studentStatus(s: string | null | undefined): Student["status"] { if (s === "graduated") return "Graduated"; if (s === "withdrawn") return "Withdrawn"; if (s === "discontinued" || s === "inactive") return "Inactive"; return "Active" }

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [students, setStudents] = React.useState<Student[]>(studentsSeed)
  const [faculty, setFaculty] = React.useState<Faculty[]>(facultySeed)
  const [departments, setDepartments] = React.useState<Department[]>(departmentsSeed)
  const [courses, setCourses] = React.useState<Course[]>(coursesSeed)
  const [subjects, setSubjects] = React.useState<Subject[]>(subjectsSeed)
  const [academicYears, setAcademicYears] = React.useState<AcademicYear[]>(academicYearsSeed)
  const [timetable, setTimetable] = React.useState<TimetableEntry[]>(timetableSeed)
  const [attendance, setAttendance] = React.useState<AttendanceRecord[]>(attendanceSeed)
  const [examinations, setExaminations] = React.useState<Examination[]>(examinationsSeed)
  const [examSchedules, setExamSchedules] = React.useState<ExaminationSubjectSchedule[]>(examSchedulesSeed)
  const [results, setResults] = React.useState<Result[]>(resultsSeed)
  const [feeStructures, setFeeStructures] = React.useState<FeeStructure[]>(feeStructuresSeed)
  const [studentFeeLedger, setStudentFeeLedger] = React.useState<StudentFeeLedger[]>(studentFeeLedgerSeed)
  const [payments, setPayments] = React.useState<Payment[]>(paymentsSeed)
  const [announcements, setAnnouncements] = React.useState<Announcement[]>(announcementsSeed)
  const [documents, setDocuments] = React.useState<DocumentRecord[]>(documentsSeed)
  const [users, setUsers] = React.useState<UserRecord[]>(usersSeed)
  const [studentEnrollments, setStudentEnrollments] = React.useState<StudentEnrollment[]>(studentEnrollmentsSeed)

  React.useEffect(() => {
    if (!hasSupabaseEnv()) return
    const supabase = createClient()
    ;(async () => {
      const [deptRes, courseRes, ayRes, facRes, stuRes] = await Promise.all([
        supabase.from("departments").select("id,code,name,status").order("name"),
        supabase.from("courses").select("id,code,name,department_id,degree_type,duration_years,total_semesters,status").order("name"),
        supabase.from("academic_years").select("id,name,start_date,end_date").order("start_date", { ascending: false }),
        supabase.from("faculty").select("id,employee_id,first_name,middle_name,last_name,email,phone,department_id,designation,qualification,specialization,joining_date,employment_type,status").order("first_name").limit(500),
        supabase.from("v_students_current").select("student_id,prn,first_name,middle_name,last_name,email,phone,current_status,roll_number,enrollment_status,course_name,department_name,division,semester_number,course_id,academic_year_id").order("prn").limit(1200),
      ])
      const deptRows = (deptRes.data ?? []) as DeptRow[]
      const courseRows = (courseRes.data ?? []) as CourseRow[]
      const ayRows = (ayRes.data ?? []) as AyRow[]
      const facRows = (facRes.data ?? []) as FacultyRow[]
      const stuRows = (stuRes.data ?? []) as any[]

      const deptById = new Map(deptRows.map((d) => [d.id, d]))
      const courseById = new Map(courseRows.map((c) => [c.id, c]))
      const ayById = new Map(ayRows.map((a) => [a.id, a]))

      if (deptRows.length) setDepartments(deptRows.map((d) => ({ id: d.id, name: d.name, code: d.code, hod: "", description: "", status: statusOf(d.status) })))
      if (courseRows.length) setCourses(courseRows.map((c) => ({ id: c.id, name: c.name, code: c.code, departmentId: c.department_id, department: deptById.get(c.department_id)?.name ?? "", degreeType: c.degree_type ?? "", duration: c.duration_years ?? 4, totalSemesters: c.total_semesters ?? 8, status: statusOf(c.status) })))
      if (ayRows.length) setAcademicYears(ayRows.map((a, i) => ({ id: a.id, name: a.name, startDate: a.start_date, endDate: a.end_date, isCurrent: i === 0, status: i === 0 ? "Active" : "Completed" })))
      if (facRows.length) setFaculty(facRows.map((f) => ({ id: f.id, employeeId: f.employee_id, name: [f.first_name, f.middle_name, f.last_name].filter(Boolean).join(" "), email: f.email ?? "", phone: f.phone ?? "", department: deptById.get(f.department_id)?.name ?? "", designation: f.designation ?? "", qualification: f.qualification ?? "", experience: 0, joiningDate: f.joining_date ?? "", employmentType: (f.employment_type === "contract" ? "Contract" : f.employment_type === "part_time" ? "Part-time" : "Full-time"), status: f.status === "on_leave" ? "On Leave" : f.status === "inactive" ? "Inactive" : "Active", subjects: [], specialization: f.specialization ?? undefined })))
      if (stuRows.length) setStudents(stuRows.map((s) => ({
        id: s.student_id,
        studentId: s.prn,
        prn: s.prn,
        firstName: s.first_name ?? "",
        middleName: s.middle_name ?? undefined,
        lastName: s.last_name ?? "",
        email: s.email ?? "",
        phone: s.phone ?? "",
        gender: genderOf(s.gender),
        dateOfBirth: "",
        address: "",
        departmentId: "",
        department: s.department_name ?? "",
        courseId: s.course_id ?? "",
        course: s.course_name ?? "",
        semester: Number(s.semester_number ?? 1),
        division: s.division ?? undefined,
        rollNumber: s.roll_number ?? undefined,
        academicYearId: s.academic_year_id ?? "",
        academicYear: ayById.get(s.academic_year_id)?.name ?? "",
        admissionDate: "",
        status: studentStatus(s.current_status),
        guardianName: "",
        guardianRelationship: "",
        guardianPhone: "",
        guardianEmail: "",
        guardianAddress: "",
      })))
    })().catch(() => { /* keep mock fallback */ })
  }, [])

  const value = React.useMemo(() => ({
    students, setStudents, faculty, setFaculty, departments, setDepartments, courses, setCourses,
    subjects, setSubjects, academicYears, setAcademicYears, timetable, setTimetable, attendance, setAttendance,
    examinations, setExaminations, examSchedules, setExamSchedules, results, setResults, feeStructures, setFeeStructures, studentFeeLedger, setStudentFeeLedger, payments, setPayments,
    announcements, setAnnouncements, documents, setDocuments, users, setUsers, studentEnrollments, setStudentEnrollments, uid,
  }), [students, faculty, departments, courses, subjects, academicYears, timetable, attendance, examinations, examSchedules, results, feeStructures, studentFeeLedger, payments, announcements, documents, users, studentEnrollments])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData() {
  const ctx = React.useContext(Ctx)
  if (!ctx) throw new Error("useData must be used within DataProvider")
  return ctx
}
