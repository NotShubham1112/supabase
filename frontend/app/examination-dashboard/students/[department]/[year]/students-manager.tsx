"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileUp,
  GraduationCap,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { useExamMutation, useExamQuery, invalidateExamQueries } from "../../../_lib/query"
import {
  createStudent,
  getDepartmentBySlug,
  listStudents,
  promoteStudents,
  softDeleteStudent,
  updateStudent,
} from "../../../_lib/db/students"
import type { StudentWithMeta } from "../../../_types/database"
import { semesterForYear } from "../../../_lib/validators"
import { downloadCsv } from "../../../_lib/csv"
import { AddStudentDialog, BulkImportDialog, EditStudentDialog, PromoteDialog, StudentProfileSheet } from "./student-dialogs"

const YEAR_META: Record<string, { label: string; year: 1 | 2 | 3 | 4 }> = {
  "1st-year": { label: "1st Year", year: 1 },
  "2nd-year": { label: "2nd Year", year: 2 },
  "3rd-year": { label: "3rd Year", year: 3 },
  "4th-year": { label: "4th Year", year: 4 },
}

function statusBadgeVariant(status: string): "secondary" | "outline" | "destructive" {
  if (status === "active") return "secondary"
  if (status === "left") return "destructive"
  return "outline"
}

function formatStatus(s: string) {
  return s === "active" ? "Active" : s === "inactive" ? "Inactive" : "Left"
}

export function StudentsManager() {
  const params = useParams<{ department: string; year: string }>()
  const searchParams = useSearchParams()
  const departmentSlug = params.department
  const yearSlug = params.year
  const semesterParam = searchParams.get("semester")
  const yearMeta = YEAR_META[yearSlug]
  const yearNum = yearMeta?.year
  const semester = semesterParam ? Number(semesterParam) : undefined
  const semValid = yearNum && semester && semesterForYear(yearNum).includes(semester) ? semester : undefined

  const [q, setQ] = React.useState("")
  const [status, setStatus] = React.useState<"all" | "active" | "inactive" | "left">("all")
  const [page, setPage] = React.useState(1)
  const pageSize = 10

  const [addOpen, setAddOpen] = React.useState(false)
  const [bulkOpen, setBulkOpen] = React.useState(false)
  const [editRow, setEditRow] = React.useState<StudentWithMeta | null>(null)
  const [viewRow, setViewRow] = React.useState<StudentWithMeta | null>(null)
  const [deleteRow, setDeleteRow] = React.useState<StudentWithMeta | null>(null)
  const [promoteOpen, setPromoteOpen] = React.useState(false)

  const deptQ = useExamQuery({
    queryKey: ["department", departmentSlug],
    queryFn: () => getDepartmentBySlug(departmentSlug),
  })

  const studentsQ = useExamQuery({
    queryKey: ["students", departmentSlug, yearNum, semValid, status, q, page, pageSize],
    queryFn: () =>
      listStudents({
        deptSlug: departmentSlug,
        year: yearNum,
        semester: semValid,
        status,
        query: q,
        page,
        pageSize,
      }),
    enabled: !!yearNum,
  })

  React.useEffect(() => { setPage(1) }, [q, status, departmentSlug, yearSlug, semValid])

  const rows = studentsQ.data?.rows ?? []
  const total = studentsQ.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const dept = deptQ.data

  const refresh = React.useCallback(async () => {
    await invalidateExamQueries(["students"])
    await invalidateExamQueries(["departments"])
    await studentsQ.refetch()
  }, [studentsQ])

  const createMut = useExamMutation({
    mutationFn: createStudent,
    onSuccess: async () => { toast.success("Student added."); setAddOpen(false); await refresh() },
    onError: (e) => toast.error(e.message),
  })
  const updateMut = useExamMutation({
    mutationFn: ({ id, values }: { id: string; values: any }) => updateStudent(id, values),
    onSuccess: async () => { toast.success("Student updated."); setEditRow(null); await refresh() },
    onError: (e) => toast.error(e.message),
  })
  const deleteMut = useExamMutation({
    mutationFn: (id: string) => softDeleteStudent(id),
    onSuccess: async () => { toast.success("Student marked inactive."); setDeleteRow(null); await refresh() },
    onError: (e) => toast.error(e.message),
  })
  const promoteMut = useExamMutation({
    mutationFn: promoteStudents,
    onSuccess: async (r) => { toast.success(r.message); setPromoteOpen(false); await refresh() },
    onError: (e) => toast.error(e.message),
  })

  const title = semValid
    ? `${dept?.name ?? "Department"} · ${yearMeta?.label ?? ""} · Semester ${semValid}`
    : `${dept?.name ?? "Department"} · ${yearMeta?.label ?? ""}`

  const nextSem = semValid ? semValid + 1 : undefined
  const nextYear = semValid && yearNum ? (semValid % 2 === 0 ? (Math.min(4, yearNum + 1) as 1|2|3|4) : yearNum) : undefined
  const canPromote = !!dept && !!yearNum && !!semValid && !!nextSem && nextSem <= 8 && !!nextYear

  function onExport() {
    if (rows.length === 0) { toast.error("No rows to export."); return }
    downloadCsv(
      `students-${departmentSlug}-${yearSlug}${semValid ? `-sem${semValid}` : ""}.csv`,
      rows.map((r) => ({
        roll_no: r.roll_no, prn: r.prn, name: r.name, email: r.email, department: r.department.code,
        year: r.year, semester: r.semester, batch: r.batch, status: r.status, gender: r.gender, contact: r.contact,
      })),
    )
  }

  const tableLoading = studentsQ.isLoading

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/examination-dashboard/students" className="hover:text-foreground">Students</Link>
          <ChevronRight className="size-4" />
          <Link href={`/examination-dashboard/students/${departmentSlug}`} className="hover:text-foreground">{dept?.code ?? "Dept"}</Link>
          <ChevronRight className="size-4" />
          {semValid ? (
            <>
              <Link href={`/examination-dashboard/students/${departmentSlug}/${yearSlug}`} className="hover:text-foreground">{yearMeta?.label}</Link>
              <ChevronRight className="size-4" />
              <span className="text-foreground">Semester {semValid}</span>
            </>
          ) : (
            <span className="text-foreground">{yearMeta?.label}</span>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">Manage exam-facing student records. Add, import, edit, promote, and export.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void refresh()} disabled={studentsQ.isFetching}>
              <RefreshCw className={`size-4 ${studentsQ.isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="outline" onClick={() => setBulkOpen(true)} disabled={!dept}>
              <FileUp className="size-4" />Bulk Import
            </Button>
            <Button onClick={() => setAddOpen(true)} disabled={!dept || !yearNum || !semValid}>
              <Plus className="size-4" />Add Student
            </Button>
          </div>
        </div>
      </div>

      {studentsQ.error && (
        <Card className="border-destructive/40"><CardContent className="p-4 text-sm text-destructive">Failed to load students: {studentsQ.error.message}</CardContent></Card>
      )}

      <Card>
        <CardHeader className="gap-3 border-b pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2"><GraduationCap className="size-4 text-muted-foreground" />Student List</CardTitle>
              <CardDescription>{total} record(s){dept ? ` · ${dept.code}` : ""}{yearMeta ? ` · ${yearMeta.label}` : ""}{semValid ? ` · Sem ${semValid}` : ""}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={onExport}><Download className="size-4" />Export CSV</Button>
              <Button variant="outline" size="sm" onClick={() => setPromoteOpen(true)} disabled={!canPromote || rows.length === 0}>
                <ArrowUpRight className="size-4" />Promote cohort
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search PRN, roll no, name, email..." className="pl-8" aria-label="Search students" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SlidersHorizontal className="hidden size-4 text-muted-foreground sm:block" />
              <Select value={status} onValueChange={(v) => v && setStatus(v as any)}>
                <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="left">Left</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Roll No</TableHead>
                  <TableHead>PRN</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                  <TableHead className="w-28 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-44" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="ml-auto h-8 w-20" /></TableCell>
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-36 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <GraduationCap className="size-5 opacity-50" />
                        <p className="text-sm font-medium text-foreground">No students found</p>
                        <p className="text-xs">Add a student or adjust filters. If Supabase is empty, this is the expected empty state.</p>
                        {dept && semValid && <Button size="sm" className="mt-1" onClick={() => setAddOpen(true)}><Plus className="size-4" />Add student</Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium tabular-nums">{s.roll_no}</TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">{s.prn}</TableCell>
                    <TableCell>
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-muted-foreground md:hidden">{s.email}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{s.email}</TableCell>
                    <TableCell className="hidden sm:table-cell"><Badge variant={statusBadgeVariant(s.status)}>{formatStatus(s.status)}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`View ${s.name}`} onClick={() => setViewRow(s)}><Eye className="size-4" /></Button>
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${s.name}`} onClick={() => setEditRow(s)}><Pencil className="size-4" /></Button>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" aria-label={`Deactivate ${s.name}`} onClick={() => setDeleteRow(s)} disabled={s.status === "inactive"}><Trash2 className="size-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Showing {rows.length === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}><ChevronLeft className="size-4" />Previous</Button>
              <span className="text-sm tabular-nums text-muted-foreground">Page {page} / {totalPages}</span>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>Next<ChevronRight className="size-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {dept && yearNum && semValid && (
        <AddStudentDialog open={addOpen} onOpenChange={setAddOpen} dept={dept} year={yearNum} semester={semValid} isPending={createMut.isPending}
          onSubmit={async (values) => { await createMut.mutateAsync(values) }} />
      )}

      {dept && yearNum && semValid && (
        <BulkImportDialog open={bulkOpen} onOpenChange={setBulkOpen} dept={dept} year={yearNum} semester={semValid} onImported={refresh} />
      )}

      {editRow && dept && (
        <EditStudentDialog key={editRow.id} open={!!editRow} onOpenChange={(o) => { if (!o) setEditRow(null) }} student={editRow} dept={dept}
          isPending={updateMut.isPending} onSubmit={async (values) => { await updateMut.mutateAsync({ id: editRow.id, values }) }} />
      )}

      <StudentProfileSheet open={!!viewRow} onOpenChange={(o) => { if (!o) setViewRow(null) }} student={viewRow} />

      <AlertDialog open={!!deleteRow} onOpenChange={(o) => { if (!o) setDeleteRow(null) }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate student?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteRow ? <><span className="font-medium text-foreground">{deleteRow.name}</span> ({deleteRow.prn}) will be marked inactive. This is blocked if marks exist.</> : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMut.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleteMut.isPending} onClick={() => { if (deleteRow) deleteMut.mutate(deleteRow.id) }}>
              {deleteMut.isPending ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {dept && yearNum && semValid && nextSem && nextYear && (
        <PromoteDialog open={promoteOpen} onOpenChange={setPromoteOpen} deptId={dept.id} deptName={dept.name}
          fromYear={yearNum} fromSemester={semValid} toYear={nextYear} toSemester={nextSem}
          eligibleCount={rows.filter((r) => r.status === "active").length} isPending={promoteMut.isPending}
          onConfirm={async (academicYear) => {
            await promoteMut.mutateAsync({ dept_id: dept.id, from_year: yearNum, from_semester: semValid, to_year: nextYear, to_semester: nextSem, academic_year: academicYear })
          }} />
      )}
    </div>
  )
}
