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
