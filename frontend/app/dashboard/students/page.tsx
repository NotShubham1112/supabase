"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { Student, StudentEnrollment } from "@/lib/mock-data"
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
import { MoreHorizontal, Eye, Pencil, Download, ArrowUpRight, Shuffle, ArrowRightLeft, GraduationCap, Ban } from "lucide-react"

const empty: Omit<Student, "id"> = {
  studentId: "", prn: "", firstName: "", middleName: "", lastName: "", email: "", phone: "", gender: "Male", dateOfBirth: "", address: "",
  departmentId: "", department: "", courseId: "", course: "", semester: 1, division: "A", rollNumber: "", academicYearId: "", academicYear: "2024-25", admissionDate: "", status: "Active",
  guardianName: "", guardianRelationship: "", guardianPhone: "", guardianEmail: "", guardianAddress: "",
}

export default function StudentsPage() {
  return <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}><StudentsInner /></RoleGate>
}

function StudentsInner() {
  const { students, setStudents, departments, courses, academicYears, studentEnrollments, setStudentEnrollments, uid } = useData()
  const [q, setQ] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const [courseFilter, setCourseFilter] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Student | null>(null)
  const [withdrawId, setWithdrawId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<Omit<Student, "id">>(empty)
  const [page, setPage] = React.useState(1)
  const pageSize = 10

  const filtered = students.filter((s) => {
    const hay = `${s.studentId} ${s.prn ?? ""} ${s.firstName} ${s.lastName} ${s.email} ${s.department} ${s.course} ${s.division ?? ""}`.toLowerCase()
    return (!q || hay.includes(q.toLowerCase())) && (dept === "all" || s.department === dept) && (courseFilter === "all" || s.course === courseFilter) && (status === "all" || s.status === status)
  })
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize)

  const currentAY = academicYears.find((a) => a.isCurrent)?.name
  const stats = {
    total: students.length,
    active: students.filter((s) => s.status === "Active").length,
    newAdmissions: students.filter((s) => currentAY ? s.academicYear === currentAY : false).length,
    graduated: students.filter((s) => s.status === "Graduated").length,
    withdrawn: students.filter((s) => s.status === "Withdrawn").length,
  }

  function syncNames(next: Omit<Student, "id">) {
    const dep = departments.find((d) => d.id === next.departmentId) || departments.find((d) => d.name === next.department)
    const course = courses.find((c) => c.id === next.courseId) || courses.find((c) => c.name === next.course)
    const ay = academicYears.find((a) => a.id === next.academicYearId) || academicYears.find((a) => a.name === next.academicYear)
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

  function upsertEnrollment(student: Student, status: StudentEnrollment["status"] = "Enrolled") {
    setStudentEnrollments((prev) => {
      const idx = prev.findIndex((e) => e.studentId === student.id && e.academicYear === student.academicYear && e.semester === student.semester && e.course === student.course)
      const rec: StudentEnrollment = {
        id: idx >= 0 ? prev[idx].id : uid("en"),
        studentId: student.id,
        academicYearId: student.academicYearId || academicYears.find((a)=>a.name===student.academicYear)?.id || "",
        academicYear: student.academicYear,
        courseId: student.courseId,
        course: student.course,
        semester: student.semester,
        division: student.division,
        rollNumber: student.rollNumber,
        status,
      }
      if (idx >= 0) { const copy = [...prev]; copy[idx] = { ...copy[idx], ...rec }; return copy }
      return [rec, ...prev]
    })
  }

  function openAdd() {
    const ay = academicYears.find((a) => a.isCurrent) || academicYears[0]
    setEditing(null)
    setForm({ ...empty, studentId: `YBIT-2026-${String(students.length + 1).padStart(3, "0")}`, academicYearId: ay?.id ?? "", academicYear: ay?.name ?? "2024-25" })
    setOpen(true)
  }
  function openEdit(s: Student) { setEditing(s); const { id, ...rest } = s; void id; setForm({ ...empty, ...rest }); setOpen(true) }

  function save() {
    const f = syncNames(form)
    if (!f.firstName || !f.lastName || !f.studentId || !f.department || !f.course) { toast.error("Fill required fields (name, student ID, department, course)."); return }
    if (editing) {
      const updated: Student = { ...editing, ...f }
      setStudents((prev) => prev.map((s) => s.id === editing.id ? updated : s))
      upsertEnrollment(updated, updated.status === "Withdrawn" ? "Withdrawn" : updated.status === "Graduated" ? "Completed" : "Enrolled")
      toast.success("Student updated.")
    } else {
      const created: Student = { id: uid("stu"), ...f }
      setStudents((prev) => [created, ...prev])
      upsertEnrollment(created, "Enrolled")
      toast.success("Student added.")
    }
    setOpen(false)
  }

  function mutateStudent(id: string, mut: (s: Student) => Student, enrollmentStatus?: StudentEnrollment["status"], msg?: string) {
    setStudents((prev) => prev.map((s) => {
      if (s.id !== id) return s
      const next = mut(s)
      // side-effect-safe enough in this local demo; schedule micro
      setTimeout(() => upsertEnrollment(next, enrollmentStatus ?? (next.status === "Withdrawn" ? "Withdrawn" : next.status === "Graduated" ? "Completed" : "Enrolled")), 0)
      return next
    }))
    if (msg) toast.success(msg)
  }

  function promote(s: Student) {
    const nextSem = Math.min(12, (s.semester || 1) + 1)
    mutateStudent(s.id, (x) => ({ ...x, semester: nextSem, status: "Active" }), "Promoted", `Promoted to semester ${nextSem}.`)
  }
  function markGraduated(s: Student) { mutateStudent(s.id, (x) => ({ ...x, status: "Graduated" }), "Completed", "Student marked as graduated.") }
  function withdraw() {
    if (!withdrawId) return
    mutateStudent(withdrawId, (x) => ({ ...x, status: "Withdrawn" }), "Withdrawn", "Student withdrawn.")
    setWithdrawId(null)
  }
  function changeDivision(s: Student) {
    const d = window.prompt("Enter new division (e.g. A, B, C):", s.division || "A")
    if (!d) return
    mutateStudent(s.id, (x) => ({ ...x, division: d.trim().toUpperCase() }), "Enrolled", "Division updated.")
  }
  function transferCourse(s: Student) {
    const names = courses.map((c) => c.name).join(", ")
    const name = window.prompt(`Enter target course name exactly:\n${names}`, s.course)
    if (!name) return
    const course = courses.find((c) => c.name.toLowerCase() === name.trim().toLowerCase())
    if (!course) { toast.error("Course not found."); return }
    const dep = departments.find((d) => d.id === course.departmentId) || departments.find((d)=>d.name===course.department)
    mutateStudent(s.id, (x) => ({ ...x, courseId: course.id, course: course.name, departmentId: dep?.id ?? x.departmentId, department: dep?.name ?? course.department }), "Enrolled", "Course transfer recorded.")
  }

  function exportCsv() {
    const header = ["Student ID","PRN","Name","Department","Course","Semester","Division","Status","Academic Year"]
    const lines = filtered.map((s) => [s.studentId, s.prn ?? "", `${s.firstName} ${s.lastName}`, s.department, s.course, s.semester, s.division ?? "", s.status, s.academicYear])
    const csv = [header, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "students.csv"; a.click(); URL.revokeObjectURL(a.href)
    toast.success("Students exported.")
  }

  const set = (k: keyof Omit<Student, "id">, v: string | number) => setForm((p) => ({ ...p, [k]: v }))

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Students" description="Manage student records, enrollment, and profiles." actionLabel="Add Student" onAction={openAdd}>
        <Button variant="outline" onClick={exportCsv}><Download className="size-4" />Export CSV</Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[ ["Total Enrolled", stats.total], ["Currently Active", stats.active], ["New Admissions", stats.newAdmissions], ["Graduated", stats.graduated], ["Withdrawn", stats.withdrawn] ].map(([label, value]) => (
          <Card key={String(label)}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader><CardContent><div className="text-2xl font-semibold">{value as number}</div></CardContent></Card>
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
                {departments.map((d) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Select value={courseFilter} onValueChange={(v) => { if (v) { setCourseFilter(v); setPage(1) } }}>
              <SelectTrigger className="w-full md:w-[240px]"><SelectValue placeholder="Course" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All courses</SelectItem>
                {courses.map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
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
            <div className="md:ml-auto text-sm text-muted-foreground">{filtered.length} record(s)</div>
          </div>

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
                {rows.length === 0 ? <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No students found.</TableCell></TableRow> : rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.studentId}</TableCell>
                    <TableCell>
                      <Link href={`/dashboard/students/${s.id}`} className="font-medium hover:underline">{s.firstName} {s.lastName}</Link>
                      <div className="text-xs text-muted-foreground">{s.email}</div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{s.department}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.course}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.semester}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.division || "—"}</TableCell>
                    <TableCell><StatusBadge status={s.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem render={<Link href={`/dashboard/students/${s.id}`} />}><Eye className="size-4" />View</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(s)}><Pencil className="size-4" />Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => promote(s)}><ArrowUpRight className="size-4" />Promote</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => changeDivision(s)}><Shuffle className="size-4" />Change division</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => transferCourse(s)}><ArrowRightLeft className="size-4" />Transfer course</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => markGraduated(s)}><GraduationCap className="size-4" />Mark graduated</DropdownMenuItem>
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
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Student" : "Add Student"}</DialogTitle>
            <DialogDescription>{editing ? "Update student details and enrollment assignment." : "Register a student (frontend demo state)."}</DialogDescription>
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
                <div className="space-y-2"><Label>Student ID *</Label><Input value={form.studentId} onChange={(e) => set("studentId", e.target.value)} /></div>
                <div className="space-y-2"><Label>PRN / Registration No.</Label><Input value={form.prn ?? ""} onChange={(e) => set("prn", e.target.value)} /></div>
                <div className="space-y-2"><Label>Admission Date</Label><Input type="date" value={form.admissionDate} onChange={(e) => set("admissionDate", e.target.value)} /></div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Department *</Label>
                  <Select value={form.departmentId || undefined} onValueChange={(v) => { if (!v) return; const d = departments.find((x)=>x.id===v); setForm((p)=>({ ...p, departmentId:v, department:d?.name ?? p.department, courseId:"", course:"" })) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent><SelectGroup>{departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Course *</Label>
                  <Select value={form.courseId || undefined} onValueChange={(v) => { if (!v) return; const c = courses.find((x)=>x.id===v); const dep = departments.find((d)=>d.id===c?.departmentId); setForm((p)=>({ ...p, courseId:v, course:c?.name ?? p.course, departmentId:c?.departmentId ?? p.departmentId, department:dep?.name ?? c?.department ?? p.department })) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select course" /></SelectTrigger>
                    <SelectContent><SelectGroup>{courses.filter((c)=> !form.departmentId || c.departmentId===form.departmentId).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="space-y-2"><Label>Academic Year of Admission</Label>
                  <Select value={form.academicYearId || undefined} onValueChange={(v) => { if (!v) return; const ay = academicYears.find((x)=>x.id===v); setForm((p)=>({ ...p, academicYearId:v, academicYear:ay?.name ?? p.academicYear })) }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select academic year" /></SelectTrigger>
                    <SelectContent><SelectGroup>{academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.isCurrent?" (current)":""}</SelectItem>)}</SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Current Semester</Label><Input type="number" min={1} max={12} value={form.semester} onChange={(e) => set("semester", Number(e.target.value))} /></div>
                <div className="space-y-2"><Label>Enrollment Status</Label>
                  <Select value={form.status} onValueChange={(v) => { if (v) set("status", v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem><SelectItem value="Graduated">Graduated</SelectItem><SelectItem value="Withdrawn">Withdrawn</SelectItem></SelectGroup></SelectContent></Select>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Division / Section</Label><Input value={form.division ?? ""} onChange={(e) => set("division", e.target.value.toUpperCase())} placeholder="A" /></div>
                <div className="space-y-2"><Label>Roll Number</Label><Input value={form.rollNumber ?? ""} onChange={(e) => set("rollNumber", e.target.value)} /></div>
              </div>
            </div>

            <div className="border-t pt-4"><p className="mb-3 text-sm font-medium">Guardian Information</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Guardian Name</Label><Input value={form.guardianName} onChange={(e) => set("guardianName", e.target.value)} /></div>
                <div className="space-y-2"><Label>Relationship</Label><Input value={form.guardianRelationship} onChange={(e) => set("guardianRelationship", e.target.value)} /></div>
                <div className="space-y-2"><Label>Guardian Phone</Label><Input value={form.guardianPhone} onChange={(e) => set("guardianPhone", e.target.value)} /></div>
                <div className="space-y-2"><Label>Guardian Email</Label><Input value={form.guardianEmail} onChange={(e) => set("guardianEmail", e.target.value)} /></div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save changes" : "Add student"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!withdrawId} onOpenChange={(o) => { if (!o) setWithdrawId(null) }} title="Withdraw student?" description="This will mark the student as Withdrawn and record the enrollment status. No record is deleted." confirmLabel="Withdraw" onConfirm={withdraw} />
    </div>
  )
}
