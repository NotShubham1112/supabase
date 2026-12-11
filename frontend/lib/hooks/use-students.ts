"use client"

import { getDb } from "@/lib/services/client"
import { friendlyError } from "@/lib/services/errors"
import { invalidateErpQueries, useErpMutation, useErpQuery } from "@/lib/services/query"
import {
  changeDivision,
  createStudent,
  getStudent,
  listLookup,
  listStudents,
  promoteStudent,
  setStudentStatus,
  transferStudent,
  updateStudent,
  type StudentListParams,
  type StudentProfile,
  type StudentSaveInput,
} from "@/lib/services/students"

export function useStudents(params: StudentListParams) {
  return useErpQuery({
    queryKey: ["students", params],
    queryFn: () => listStudents(getDb(), params),
  })
}

export function useStudent(id: string) {
  return useErpQuery({
    queryKey: ["student", id],
    queryFn: () => getStudent(getDb(), id),
    enabled: !!id,
  })
}

export function useStudentLookups() {
  return useErpQuery({
    queryKey: ["student-lookups"],
    queryFn: () => listLookup(getDb()),
  })
}

export function useStudentMutations() {
  const save = useErpMutation({
    mutationFn: async (input: StudentSaveInput) => {
      if (input.id) return updateStudent(getDb(), input.id, input)
      return createStudent(getDb(), input)
    },
    onSuccess: async () => { await invalidateErpQueries(["students"]); await invalidateErpQueries(["student"]) },
  })

  const setStatus = useErpMutation({
    mutationFn: (args: { id: string; status: "Active" | "Inactive" | "Graduated" | "Withdrawn" }) => setStudentStatus(getDb(), args.id, args.status),
    onSuccess: async () => { await invalidateErpQueries(["students"]); await invalidateErpQueries(["student"]) },
  })

  const promote = useErpMutation({
    mutationFn: (args: { studentId: string; academicYearId: string; courseId: string; semester: number; division: string; rollNumber: string }) => promoteStudent(getDb(), args),
    onSuccess: async () => { await invalidateErpQueries(["students"]); await invalidateErpQueries(["student"]) },
  })

  const transfer = useErpMutation({
    mutationFn: (args: { studentId: string; academicYearId: string; courseId: string; semester: number; division: string; rollNumber: string }) => transferStudent(getDb(), args),
    onSuccess: async () => { await invalidateErpQueries(["students"]); await invalidateErpQueries(["student"]) },
  })

  const division = useErpMutation({
    mutationFn: (args: { enrollmentId?: string; studentId: string; academicYearId: string; courseId: string; semester: number; division: string; rollNumber?: string }) => changeDivision(getDb(), args),
    onSuccess: async () => { await invalidateErpQueries(["students"]); await invalidateErpQueries(["student"]) },
  })

  return { save, setStatus, promote, transfer, division }
}

export type { StudentListParams, StudentProfile, StudentSaveInput }
export { friendlyError }