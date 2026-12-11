"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Pencil, ArrowUpRight, Shuffle, ArrowRightLeft, GraduationCap, Ban } from "lucide-react"
import { useStudent, useStudentLookups, useStudentMutations, friendlyError, type StudentSaveInput } from "@/lib/hooks/use-students"
import type { Student } from "@/lib/types/erp"

export default function StudentDetailClient({ id }: { id: string }) {
  const { data: student, error, isLoading } = useStudent(id)
  const lookups = useStudentLookups()
  const departments = lookups.data?.departments ?? []
  const courses = lookups.data?.courses ?? []
  const academicYears = lookups.data?.academicYears ?? []
  const { save, setStatus, promote, transfer, division } = useStudentMutations()
  const busy = save.isPending || setStatus.isPending || promote.isPending || transfer.isPending || division.isPending

  const [editOpen, setEditOpen] = React.useState(false)
  const [withdrawOpen, setWithdrawOpen] = React.useState(false)
  const [form, setForm] = React.useState<StudentSaveInput | null>(null)

  function openEdit() {
    if (!student) return
    setForm({
      id: student.id, studentId: student.studentId, prn: student.prn ?? student.studentId,
      firstName: student.firstName, middleName: student.middleName ?? "", lastName: student.lastName,
      email: student.email ?? "", phone: student.phone ?? "", gender: student.gender ?? "Male",
      dateOfBirth: student.dateOfBirth ?? "", address: student.address ?? "",
      departmentId: student.departmentId ?? "", department: student.department,
      courseId: student.courseId ?? "", course: student.course,
      semester: student.semester || 1, division: student.division || "A", rollNumber: student.rollNumber || "",
      academicYearId: student.academicYearId ?? "", academicYear: student.academicYear ?? "",
      admissionDate: student.admissionDate || "", status: student.status,
      guardianName: student.guardianName ?? "", guardianRelationship: student.guardianRelationship ?? "",
      guardianPhone: student.guardianPhone ?? "", guardianEmail: student.guardianEmail ?? "", guardianAddress: student.guardianAddress ?? "",
    })
    setEditOpen(true)
  }

  const set = (k: keyof StudentSaveInput, v: string | number) => setForm((p) => p ? ({ ...p, [k]: v }) : p)

  async function saveEdit() {
    if (!form) return
    if (!form.firstName || !form.lastName || !(form.prn || form.studentId) || !form.departmentId || !form.courseId) { toast.error("Fill required fields."); return }
    try { await save.mutateAsync(form); toast.success("Student updated."); setEditOpen(false) } catch (e) { toast.error(friendlyError(e, "Failed to update student.")) }
  }

  async function doPromote() {
    if (!student) return
    try {
      const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
      if (!student.courseId || !ay?.id) { toast.error("Missing course or active academic year."); return }
      const nextSem = Math.min(12, (student.semester || 1) + 1)
      await promote.mutateAsync({ studentId: student.id, academicYearId: ay.id, courseId: student.courseId, semester: nextSem, division: student.division || "A", rollNumber: student.rollNumber || student.prn || student.studentId })
      toast.success(`Promoted to semester ${nextSem}.`)
    } catch (e) { toast.error(friendlyError(e, "Failed to promote student.")) }
  }
  async function doChangeDivision() {
    if (!student) return
    const d = window.prompt("Enter new division:", student.division || "A")
    if (!d) return
    try {
      const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
      if (!student.courseId || !(student.academicYearId || ay?.id)) { toast.error("Missing course or academic year."); return }
      await division.mutateAsync({ studentId: student.id, academicYearId: student.academicYearId || ay!.id, courseId: student.courseId, semester: student.semester || 1, division: d.trim().toUpperCase(), rollNumber: student.rollNumber || student.prn || student.studentId })
      toast.success("Division updated.")
    } catch (e) { toast.error(friendlyError(e, "Failed to change division.")) }
  }
  async function doTransfer() {
    if (!student) return
    const name = window.prompt(`Enter target course name exactly:\n${courses.map((c:any)=>c.name).join(", ")}`, student.course)
    if (!name) return
    const course = courses.find((c: any) => c.name.toLowerCase() === name.trim().toLowerCase())
    if (!course) { toast.error("Course not found."); return }
    try {
      const ay = academicYears.find((a: any) => a.is_active) || academicYears[0]
      if (!ay?.id) { toast.error("Missing active academic year."); return }
      await transfer.mutateAsync({ studentId: student.id, academicYearId: ay.id, courseId: course.id, semester: student.semester || 1, division: student.division || "A", rollNumber: student.rollNumber || student.prn || student.studentId })
      toast.success("Course transfer recorded.")
    } catch (e) { toast.error(friendlyError(e, "Failed to transfer student.")) }
  }
  async function markGraduated() { if (!student) return; try { await setStatus.mutateAsync({ id: student.id, status: "Graduated" }); toast.success("Student marked as graduated.") } catch (e) { toast.error(friendlyError(e, "Failed to update status.")) } }
  async function doWithdraw() { if (!student) return; try { await setStatus.mutateAsync({ id: student.id, status: "Withdrawn" }); toast.success("Student withdrawn."); setWithdrawOpen(false) } catch (e) { toast.error(friendlyError(e, "Failed to withdraw student.")) } }

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-40 w-full" /></div>
  if (error) return <div className="space-y-4"><Button variant="outline" render={<Link href="/principal-dashboard/students" />}><ArrowLeft className="size-4" />Back to Students</Button><Card><CardContent className="py-10 text-center text-destructive">{error.message}</CardContent></Card></div>
  if (!student) {
    return (
      <div className="space-y-4">
        <Button variant="outline" render={<Link href="/principal-dashboard/students" />}><ArrowLeft className="size-4" />Back to Students</Button>
        <Card><CardContent className="py-10 text-center text-muted-foreground">Student not found.</CardContent></Card>
      </div>
    )
  }

  const enrollments = student.enrollments ?? []

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit" render={<Link href="/principal-dashboard/students" />}><ArrowLeft className="size-4" />Back to Students</Button>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{student.firstName} {student.lastName}</h2>
            <p className="text-sm text-muted-foreground">{student.studentId}{student.prn ? ` • PRN ${student.prn}` : ""} • {student.course || "—"}</p>
          </div>
          <div className="flex flex-wrap gap-2"><StatusBadge status={student.status} /><span className="text-sm text-muted-foreground">Sem {student.semester} • Div {student.division || "—"}</span></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openEdit} disabled={busy}><Pencil className="size-4" />Edit</Button>
          <Button variant="outline" onClick={() => void doPromote()} disabled={busy}><ArrowUpRight className="size-4" />Promote</Button>
          <Button variant="outline" onClick={() => void doChangeDivision()} disabled={busy}><Shuffle className="size-4" />Division</Button>
          <Button variant="outline" onClick={() => void doTransfer()} disabled={busy}><ArrowRightLeft className="size-4" />Transfer</Button>
          <Button variant="outline" onClick={() => void markGraduated()} disabled={busy}><GraduationCap className="size-4" />Graduate</Button>
          <Button variant="destructive" onClick={() => setWithdrawOpen(true)} disabled={busy}><Ban className="size-4" />Withdraw</Button>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="personal">Personal Information</TabsTrigger>
          <TabsTrigger value="academic">Academic Records</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="results">Examinations & Results</TabsTrigger>
          <TabsTrigger value="fees">Fee Ledger</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="pt-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle className="text-base">Student Summary</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Student ID</p><p className="font-medium">{student.studentId}</p></div>
              <div><p className="text-muted-foreground">PRN</p><p className="font-medium">{student.prn || "—"}</p></div>
              <div><p className="text-muted-foreground">Department</p><p className="font-medium">{student.department || "—"}</p></div>
              <div><p className="text-muted-foreground">Course</p><p className="font-medium">{student.course || "—"}</p></div>
              <div><p className="text-muted-foreground">Semester</p><p className="font-medium">{student.semester || "—"}</p></div>
              <div><p className="text-muted-foreground">Division / Roll</p><p className="font-medium">{student.division || "—"} / {student.rollNumber || "—"}</p></div>
              <div><p className="text-muted-foreground">Academic Year</p><p className="font-medium">{student.academicYear || "—"}</p></div>
              <div><p className="text-muted-foreground">Admission Date</p><p className="font-medium">{student.admissionDate || "—"}</p></div>
            </CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Contact</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Email</p><p className="font-medium">{student.email || "—"}</p></div>
              <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{student.phone || "—"}</p></div>
              <div><p className="text-muted-foreground">Gender</p><p className="font-medium">{student.gender || "—"}</p></div>
              <div><p className="text-muted-foreground">DOB</p><p className="font-medium">{student.dateOfBirth || "—"}</p></div>
              <div className="col-span-2"><p className="text-muted-foreground">Address</p><p className="font-medium">{student.address || "—"}</p></div>
            </CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="personal" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Personal & Guardian Information</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div><p className="text-muted-foreground">Full Name</p><p className="font-medium">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(" ")}</p></div>
            <div><p className="text-muted-foreground">Guardian</p><p className="font-medium">{student.guardianName || "—"} ({student.guardianRelationship || "—"})</p></div>
            <div><p className="text-muted-foreground">Guardian Phone</p><p className="font-medium">{student.guardianPhone || "—"}</p></div>
            <div><p className="text-muted-foreground">Guardian Email</p><p className="font-medium">{student.guardianEmail || "—"}</p></div>
            <div className="sm:col-span-2"><p className="text-muted-foreground">Guardian Address</p><p className="font-medium">{student.guardianAddress || "Not recorded"}</p></div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="academic" className="pt-4">
          <Card><CardHeader><CardTitle className="text-base">Enrollment History</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow><TableHead>Academic Year</TableHead><TableHead>Course</TableHead><TableHead>Semester</TableHead><TableHead>Division</TableHead><TableHead>Roll No.</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {enrollments.length === 0 ? <TableRow><TableCell colSpan={6} className="h-20 text-center text-muted-foreground">No enrollment records.</TableCell></TableRow> : enrollments.map((e) => (
                    <TableRow key={e.id}><TableCell>{e.academicYear || "—"}</TableCell><TableCell>{e.course || "—"}</TableCell><TableCell>{e.semester}</TableCell><TableCell>{e.division || "—"}</TableCell><TableCell>{e.rollNumber || "—"}</TableCell><TableCell><StatusBadge status={e.status} /></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent></Card>
        </TabsContent>

        {(["attendance", "results", "fees", "documents"] as const).map((tab) => (
          <TabsContent key={tab} value={tab} className="pt-4">
            <Card><CardHeader><CardTitle className="text-base">{tab === "results" ? "Examinations & Results" : tab === "fees" ? "Fee Ledger" : tab[0].toUpperCase() + tab.slice(1)}</CardTitle></CardHeader>
              <CardContent><div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">No records loaded. This module is not connected to Supabase in this slice.</div></CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Edit Student</DialogTitle><DialogDescription>Update student record.</DialogDescription></DialogHeader>
          {form && (
            <div className="grid gap-4 py-2 sm:grid-cols-2">
              <div className="space-y-2"><Label>First Name *</Label><Input value={form.firstName} onChange={(e)=>set("firstName", e.target.value)} /></div>
              <div className="space-y-2"><Label>Last Name *</Label><Input value={form.lastName} onChange={(e)=>set("lastName", e.target.value)} /></div>
              <div className="space-y-2"><Label>Student ID / PRN *</Label><Input value={form.prn ?? ""} onChange={(e)=>{ set("prn", e.target.value); set("studentId", e.target.value) }} /></div>
              <div className="space-y-2"><Label>Admission Date</Label><Input type="date" value={form.admissionDate} onChange={(e)=>set("admissionDate", e.target.value)} /></div>
              <div className="space-y-2"><Label>Department</Label>
                <Select value={form.departmentId || undefined} onValueChange={(v)=>{ if(!v) return; const d=departments.find((x:any)=>x.id===v); setForm((p)=>p?{...p,departmentId:v,department:d?.name ?? p.department}:p) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Department" /></SelectTrigger>
                  <SelectContent><SelectGroup>{departments.map((d:any)=><SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Course</Label>
                <Select value={form.courseId || undefined} onValueChange={(v)=>{ if(!v) return; const c=courses.find((x:any)=>x.id===v); const dep=departments.find((d:any)=>d.id===c?.department_id); setForm((p)=>p?{...p,courseId:v,course:c?.name ?? p.course,departmentId:c?.department_id ?? p.departmentId,department:dep?.name ?? p.department}:p) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Course" /></SelectTrigger>
                  <SelectContent><SelectGroup>{courses.filter((c:any)=>!form.departmentId || c.department_id===form.departmentId).map((c:any)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Academic Year</Label>
                <Select value={form.academicYearId || undefined} onValueChange={(v)=>{ if(!v) return; const ay=academicYears.find((x:any)=>x.id===v); setForm((p)=>p?{...p,academicYearId:v,academicYear:ay?.name ?? p.academicYear}:p) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Academic year" /></SelectTrigger>
                  <SelectContent><SelectGroup>{academicYears.map((a:any)=><SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Semester</Label><Input type="number" min={1} max={12} value={form.semester} onChange={(e)=>set("semester", Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Division</Label><Input value={form.division ?? ""} onChange={(e)=>set("division", e.target.value.toUpperCase())} /></div>
              <div className="space-y-2"><Label>Roll Number</Label><Input value={form.rollNumber ?? ""} onChange={(e)=>set("rollNumber", e.target.value)} /></div>
              <div className="space-y-2"><Label>Status</Label>
                <Select value={form.status} onValueChange={(v)=>{ if(v) set("status", v as any) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem><SelectItem value="Graduated">Graduated</SelectItem><SelectItem value="Withdrawn">Withdrawn</SelectItem></SelectGroup></SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>Phone</Label><Input value={form.phone ?? ""} onChange={(e)=>set("phone", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Email</Label><Input value={form.email ?? ""} onChange={(e)=>set("email", e.target.value)} /></div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={()=>setEditOpen(false)} disabled={busy}>Cancel</Button><Button onClick={() => void saveEdit()} disabled={busy}>{save.isPending ? "Saving..." : "Save changes"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={withdrawOpen} onOpenChange={setWithdrawOpen} title="Withdraw student?" description="This will mark the student as Withdrawn in the database. No records are deleted." confirmLabel={setStatus.isPending ? "Working..." : "Withdraw"} onConfirm={() => void doWithdraw()} />
    </div>
  )
}