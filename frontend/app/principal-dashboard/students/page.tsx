"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { MoreHorizontal, Eye, Pencil, Download, ArrowUpRight, Shuffle, ArrowRightLeft, GraduationCap, Ban } from "lucide-react"
import { useStudentLookups, useStudentMutations, useStudents, friendlyError, type StudentSaveInput } from "@/lib/hooks/use-students"
import type { Student } from "@/lib/types/erp"

const empty: StudentSaveInput = {
  studentId: "", prn: "", firstName: "", middleName: "", lastName: "", email: "", phone: "", gender: "Male", dateOfBirth: "", address: "",
  departmentId: "", department: "", courseId: "", course: "", semester: 1, division: "A", rollNumber: "", academicYearId: "", academicYear: "", admissionDate: "", status: "Active",
  guardianName: "", guardianRelationship: "", guardianPhone: "", guardianEmail: "", guardianAddress: "",
}

export default function StudentsPage() {
  return <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}><StudentsInner /></RoleGate>
}

function StudentsInner() {
  const [q, setQ] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const [courseFilter, setCourseFilter] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Student | null>(null)
  const [withdrawId, setWithdrawId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<StudentSaveInput>(empty)
  const [page, setPage] = React.useState(1)
  const pageSize = 10

  const lookups = useStudentLookups()
  const departments = lookups.data?.departments ?? []
  const courses = lookups.data?.courses ?? []
  const academicYears = lookups.data?.academicYears ?? []
  const ayName = academicYears.find((a: any) => a.id === (academicYears.find((x:any)=>x.is_active)?.id))?.name
  void ayName

  const params = React.useMemo(() => ({ query: q || undefined, department: dept, course: courseFilter, academicYear: "all" as const, status: status as any, page, pageSize }), [q, dept, courseFilter, status, page])
  const { data, error, isLoading, isFetching } = useStudents(params)
  const rows = data?.rows ?? []
  const total = data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const { save, setStatus: setStatusMut, promote, transfer, division } = useStudentMutations()
  const busy = save.isPending || setStatusMut.isPending || promote.isPending || transfer.isPending || division.isPending

  const stats = {
    total,
    active: rows.filter((s) => s.status === "Active").length, // page-level hint
    newAdmissions: 0,
    graduated: rows.filter((s) => s.status === "Graduated").length,
    withdrawn: rows.filter((s) => s.status === "Withdrawn").length,
  }

  function syncNames(next: StudentSaveInput) {
    const dep = departments.find((d: any) => d.id === next.departmentId) || departments.find((d: any) => d.name === next.department)
    const course = courses.find((c: any) => c.id === next.courseId) || courses.find((c: any) => c.name === next.course)
    const ay = academicYears.find((a: any) => a.id === next.academicYearId) || academicYears.find((a: any) => a.name === next.academicYear)
    return {
      ...next,
      departmentId: dep?.id ?? next.departmentId,
      department: dep?.name ?? next.department,
      courseId: course?.id ?? next.courseId,
      course: course?.name ?? next.course,
      academicYearId: ay?.id ?? next.academicYearId,
      academicYear: ay?.name ?? next.academicYear,
    }
  }

  function openAdd() {
    const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
    setEditing(null)
    setForm({ ...empty, admissionDate: new Date().toISOString().slice(0, 10), academicYearId: ay?.id ?? "", academicYear: ay?.name ?? "" })
    setOpen(true)
  }
  function openEdit(s: Student) {
    setEditing(s)
    setForm({
      id: s.id, studentId: s.studentId, prn: s.prn ?? s.studentId, firstName: s.firstName, middleName: s.middleName ?? "", lastName: s.lastName,
      email: s.email ?? "", phone: s.phone ?? "", gender: s.gender ?? "Male", dateOfBirth: s.dateOfBirth ?? "", address: s.address ?? "",
      departmentId: s.departmentId ?? "", department: s.department, courseId: s.courseId ?? "", course: s.course, semester: s.semester || 1,
      division: s.division || "A", rollNumber: s.rollNumber || "", academicYearId: s.academicYearId ?? "", academicYear: s.academicYear ?? "",
      admissionDate: s.admissionDate || "", status: s.status, guardianName: s.guardianName ?? "", guardianRelationship: s.guardianRelationship ?? "",
      guardianPhone: s.guardianPhone ?? "", guardianEmail: s.guardianEmail ?? "", guardianAddress: s.guardianAddress ?? "",
    })
    setOpen(true)
  }

  async function onSave() {
    const f = syncNames(form)
    if (!f.firstName || !f.lastName || !(f.prn || f.studentId) || !f.departmentId || !f.courseId || !f.academicYearId) {
      toast.error("Fill required fields (name, PRN/ID, department, course, academic year)."); return
    }
    try {
      await save.mutateAsync(f)
      toast.success(editing ? "Student updated." : "Student added.")
      setOpen(false)
    } catch (e) { toast.error(friendlyError(e, "Failed to save student.")) }
  }

  async function doPromote(s: Student) {
    try {
      const nextSem = Math.min(12, (s.semester || 1) + 1)
      const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
      if (!s.courseId || !ay?.id) { toast.error("Missing course or active academic year for promotion."); return }
      await promote.mutateAsync({ studentId: s.id, academicYearId: ay.id, courseId: s.courseId, semester: nextSem, division: s.division || "A", rollNumber: s.rollNumber || s.prn || s.studentId })
      toast.success(`Promoted to semester ${nextSem}.`)
    } catch (e) { toast.error(friendlyError(e, "Failed to promote student.")) }
  }
  async function markGraduated(s: Student) {
    try { await setStatusMut.mutateAsync({ id: s.id, status: "Graduated" }); toast.success("Student marked as graduated.") } catch (e) { toast.error(friendlyError(e, "Failed to update status.")) }
  }
  async function withdraw() {
    if (!withdrawId) return
    try { await setStatusMut.mutateAsync({ id: withdrawId, status: "Withdrawn" }); toast.success("Student withdrawn."); setWithdrawId(null) } catch (e) { toast.error(friendlyError(e, "Failed to withdraw student.")) }
  }
  async function changeDivision(s: Student) {
    const d = window.prompt("Enter new division (e.g. A, B, C):", s.division || "A")
    if (!d) return
    try {
      const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
      if (!s.courseId || !ay?.id) { toast.error("Missing course or academic year."); return }
      await division.mutateAsync({ studentId: s.id, academicYearId: s.academicYearId || ay.id, courseId: s.courseId, semester: s.semester || 1, division: d.trim().toUpperCase(), rollNumber: s.rollNumber || s.prn || s.studentId })
      toast.success("Division updated.")
    } catch (e) { toast.error(friendlyError(e, "Failed to change division.")) }
  }
  async function transferCourse(s: Student) {
    const names = courses.map((c: any) => c.name).join(", ")
    const name = window.prompt(`Enter target course name exactly:\n${names}`, s.course)
    if (!name) return
    const course = courses.find((c: any) => c.name.toLowerCase() === name.trim().toLowerCase())
    if (!course) { toast.error("Course not found."); return }
    try {
      const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
      if (!ay?.id) { toast.error("Missing active academic year."); return }
      await transfer.mutateAsync({ studentId: s.id, academicYearId: ay.id, courseId: course.id, semester: s.semester || 1, division: s.division || "A", rollNumber: s.rollNumber || s.prn || s.studentId })
      toast.success("Course transfer recorded.")
    } catch (e) { toast.error(friendlyError(e, "Failed to transfer student.")) }
  }

  function exportCsv() {
    const header = ["Student ID","PRN","Name","Department","Course","Semester","Division","Status","Academic Year"]
    const lines = rows.map((s) => [s.studentId, s.prn ?? "", `${s.firstName} ${s.lastName}`, s.department, s.course, s.semester, s.division ?? "", s.status, s.academicYear])
    const csv = [header, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "students.csv"; a.click(); URL.revokeObjectURL(a.href)
    toast.success("Students exported.")
  }

  const set = (k: keyof StudentSaveInput, v: string | number) => setForm((p) => ({ ...p, [k]: v }))

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Students" description="Manage student records, enrollment, and profiles." actionLabel="Add Student" onAction={openAdd}>
        <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}><Download className="size-4" />Export CSV</Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[ ["Total (filtered)", total], ["Active (page)", stats.active], ["New Admissions", "—"], ["Graduated (page)", stats.graduated], ["Withdrawn (page)", stats.withdrawn] ].map(([label, value]) => (
          <Card key={String(label)}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader><CardContent><div className="text-2xl font-semibold">{value as any}</div></CardContent></Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search students..." />
            <Select value={dept} onValueChange={(v) => { if (v) { setDept(v); setPage(1) } }}>
              <SelectTrigger className="w-full md:w-[220px]"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All departments</SelectItem>
                {departments.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={courseFilter} onValueChange={(v) => { if (v) { setCourseFilter(v); setPage(1) } }}>
              <SelectTrigger className="w-full md:w-[240px]"><SelectValue placeholder="Course" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All courses</SelectItem>
                {courses.map((c: any) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => { if (v) { setStatus(v); setPage(1) } }}>
              <SelectTrigger className="w-full md:w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
                <SelectItem value="Graduated">Graduated</SelectItem>
                <SelectItem value="Withdrawn">Withdrawn</SelectItem>
              </SelectGroup></SelectContent>
            </Select>
            <div className="md:ml-auto text-sm text-muted-foreground">{isFetching ? "Updating..." : `${total} record(s)`}</div>
          </div>

          {error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error.message}</div> : null}

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted"><TableRow>
                <TableHead>Student ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden lg:table-cell">Department</TableHead>
                <TableHead className="hidden md:table-cell">Course</TableHead>
                <TableHead className="hidden md:table-cell">Sem</TableHead>
                <TableHead className="hidden md:table-cell">Division</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12 text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}><TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ))
                ) : rows.length === 0 ? <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No students found.</TableCell></TableRow> : rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.studentId}</TableCell>
                    <TableCell>
                      <Link href={`/principal-dashboard/students/${s.id}`} className="font-medium hover:underline">{s.firstName} {s.lastName}</Link>
                      <div className="text-xs text-muted-foreground">{s.email || "—"}</div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{s.department || "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.course || "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.semester}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.division || "—"}</TableCell>
                    <TableCell><StatusBadge status={s.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" disabled={busy} />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem render={<Link href={`/principal-dashboard/students/${s.id}`} />}><Eye className="size-4" />View</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(s)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => void doPromote(s)}><ArrowUpRight className="size-4" />Promote</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => void changeDivision(s)}><Shuffle className="size-4" />Change division</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => void transferCourse(s)}><ArrowRightLeft className="size-4" />Transfer course</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => void markGraduated(s)}><GraduationCap className="size-4" />Mark graduated</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onClick={() => setWithdrawId(s.id)}><Ban className="size-4" />Withdraw</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="text-sm text-muted-foreground">Page {page} of {pages}</div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1 || isLoading} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= pages || isLoading} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Student" : "Add Student"}</DialogTitle>
            <DialogDescription>{editing ? "Update student details." : "Register a student in the database."}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <p className="text-sm font-medium">Personal Information</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2"><Label>First Name *</Label><Input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} /></div>
              <div className="space-y-2"><Label>Middle Name</Label><Input value={form.middleName ?? ""} onChange={(e) => set("middleName", e.target.value)} /></div>
              <div className="space-y-2"><Label>Last Name *</Label><Input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
              <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
              <div className="space-y-2"><Label>Gender</Label>
                <Select value={form.gender} onValueChange={(v) => { if (v) set("gender", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectGroup></SelectContent></Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Date of Birth</Label><Input type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} /></div>
              <div className="space-y-2"><Label>Address</Label><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></div>
            </div>

            <div className="border-t pt-4"><p className="mb-3 text-sm font-medium">Academic Information</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2"><Label>Student ID / PRN *</Label><Input value={form.prn ?? ""} onChange={(e) => { set("prn", e.target.value); set("studentId", e.target.value) }} /></div>
                <div className="space-y-2"><Label>Admission Date</Label><Input type="date" value={form.admissionDate} onChange={(e) => set("admissionDate", e.target.value)} /></div>
                <div className="space-y-2"><Label>Enrollment Status</Label>
                  <Select value={form.status} onValueChange={(v) => { if (v) set("status", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem><SelectItem value="Graduated">Graduated</SelectItem><SelectItem value="Withdrawn">Withdrawn</SelectItem></SelectGroup></SelectContent></Select>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Department *</Label>
                  <Select value={form.departmentId || undefined} onValueChange={(v) => { if (!v) return; const d = departments.find((x:any)=>x.id===v); setForm((p)=>({ ...p, departmentId:v, department:d?.name ?? p.department, courseId:"", course:"" })) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent><SelectGroup>{departments.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Course *</Label>
                  <Select value={form.courseId || undefined} onValueChange={(v) => { if (!v) return; const c = courses.find((x:any)=>x.id===v); const dep = departments.find((d:any)=>d.id===c?.department_id); setForm((p)=>({ ...p, courseId:v, course:c?.name ?? p.course, departmentId:c?.department_id ?? p.departmentId, department:dep?.name ?? p.department })) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger>
                    <SelectContent><SelectGroup>{courses.filter((c:any)=> !form.departmentId || c.department_id===form.departmentId).map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="space-y-2"><Label>Academic Year of Admission *</Label>
                  <Select value={form.academicYearId || undefined} onValueChange={(v) => { if (!v) return; const ay = academicYears.find((x:any)=>x.id===v); setForm((p)=>({ ...p, academicYearId:v, academicYear:ay?.name ?? p.academicYear })) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select academic year" /></SelectTrigger>
                    <SelectContent><SelectGroup>{academicYears.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.name}{a.is_active?" (current)":""}</SelectItem>)}</SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Current Semester</Label><Input type="number" min={1} max={12} value={form.semester} onChange={(e) => set("semester", Number(e.target.value))} /></div>
                <div className="space-y-2"><Label>Division / Section</Label><Input value={form.division ?? ""} onChange={(e) => set("division", e.target.value.toUpperCase())} placeholder="A" /></div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Roll Number</Label><Input value={form.rollNumber ?? ""} onChange={(e) => set("rollNumber", e.target.value)} placeholder="Defaults to PRN" /></div>
              </div>
            </div>

            <div className="border-t pt-4"><p className="mb-3 text-sm font-medium">Guardian Information</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Guardian Name</Label><Input value={form.guardianName} onChange={(e) => set("guardianName", e.target.value)} /></div>
                <div className="space-y-2"><Label>Relationship</Label><Input value={form.guardianRelationship} onChange={(e) => set("guardianRelationship", e.target.value)} placeholder="father / mother / guardian" /></div>
                <div className="space-y-2"><Label>Guardian Phone</Label><Input value={form.guardianPhone} onChange={(e) => set("guardianPhone", e.target.value)} /></div>
                <div className="space-y-2"><Label>Guardian Email</Label><Input value={form.guardianEmail} onChange={(e) => set("guardianEmail", e.target.value)} /></div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={() => void onSave()} disabled={busy}>{save.isPending ? "Saving..." : editing ? "Save changes" : "Add student"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!withdrawId} onOpenChange={(o) => { if (!o) setWithdrawId(null) }} title="Withdraw student?" description="This will mark the student as Withdrawn in the database. No record is deleted." confirmLabel={setStatusMut.isPending ? "Working..." : "Withdraw"} onConfirm={() => void withdraw()} />
    </div>
  )
}